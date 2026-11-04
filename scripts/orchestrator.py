"""Оркестратор разработки K-Life AI (ADR-0004): выполняет задачи из tasks/ агентами автоматически.

Цикл одной задачи: отдельная ветка и git worktree → агент получает задачу (промпт через stdin) →
проверка, что изменены только разрешённые файлы → независимые проверки (validate, тесты) →
при провале агент получает вывод и новую попытку → коммит и handoff-запись в ветке задачи.
Push, merge и Pull Request оркестратор НЕ делает: это решение владельца.

Использование:
  uv run python scripts/orchestrator.py list                 состояние всех задач
  uv run python scripts/orchestrator.py run                  выполнить следующую готовую задачу
  uv run python scripts/orchestrator.py run --task ID        выполнить конкретную задачу
  uv run python scripts/orchestrator.py run --all            выполнять, пока есть готовые задачи
  uv run python scripts/orchestrator.py run --dry-run        показать, что будет сделано
  uv run python scripts/orchestrator.py reset ID [--force]   убрать worktree и ветку проваленной задачи

Подробности: docs/orchestrator.md
"""
from __future__ import annotations

import argparse
import datetime as dt
import fnmatch
import json
import os
import shutil
import subprocess
import sys
import uuid
from dataclasses import dataclass, field
from pathlib import Path

from db_init import init_db
from kb_common import ID_RE, ROOT, connect, db_path, parse_frontmatter

CONFIG_PATH = Path("agents") / "orchestrator.json"
REGISTRY_PATH = Path("agents") / "registry.json"
TASKS_DIR = Path("tasks")
TASK_STATUSES = {"draft", "ready", "cancelled"}
TASK_TYPES = {"feat", "fix", "docs", "kb", "chore", "refactor", "test"}
MAX_ATTEMPTS_LIMIT = 5
TAIL = 3000  # сколько символов вывода передавать агенту и сохранять в итог


class OrchestratorError(Exception):
    """Ошибка, после которой задачу запускать нельзя (сообщение — для человека)."""


@dataclass
class Task:
    id: str
    path: Path
    title: str = ""
    status: str = ""
    agent: str = ""
    type: str = ""
    depends_on: list[str] = field(default_factory=list)
    files: list[str] = field(default_factory=list)
    max_attempts: int = 2
    body: str = ""
    errors: list[str] = field(default_factory=list)

    def allows(self, path: str) -> bool:
        return any(fnmatch.fnmatchcase(path, pattern) for pattern in self.files)


@dataclass
class RunResult:
    task_id: str
    status: str  # succeeded | failed | dry-run
    branch: str
    attempts: int = 0
    commit_sha: str | None = None
    changed_files: list[str] = field(default_factory=list)
    summary: str = ""


def load_config(root: Path) -> dict:
    return json.loads((root / CONFIG_PATH).read_text(encoding="utf-8"))


def validate_config(config: dict) -> list[str]:
    errors = []
    for key in ("base_branch", "worktrees_dir", "logs_dir", "checks", "agents"):
        if key not in config:
            errors.append(f"в настройках нет ключа {key}")
    for check in config.get("checks", []):
        if not isinstance(check, list) or not check:
            errors.append(f"проверка должна быть непустым списком аргументов: {check!r}")
    for agent_id, agent in config.get("agents", {}).items():
        if not isinstance(agent.get("command"), list) or not agent["command"]:
            errors.append(f"агент {agent_id}: command должен быть непустым списком")
    return errors


def _display(command: list[str]) -> str:
    """Команда для человека и агента: плейсхолдер {python} показывается как python."""
    return " ".join("python" if a == "{python}" else a for a in command)


def _tail(text: str, limit: int = TAIL) -> str:
    text = text.strip()
    return text if len(text) <= limit else "…\n" + text[-limit:]


class Orchestrator:
    def __init__(self, root: Path, config: dict, db: Path, extra_env: dict | None = None):
        self.root = Path(root).resolve()
        self.config = config
        self.db = Path(db)
        self.extra_env = extra_env or {}
        errors = validate_config(config)
        if errors:
            raise OrchestratorError("; ".join(errors))
        init_db(self.db)
        registry = json.loads((self.root / REGISTRY_PATH).read_text(encoding="utf-8"))
        self.registry = {a["id"]: a for a in registry.get("agents", [])}

    # --- git ---

    def git(self, *args: str, cwd: Path | None = None, check: bool = True,
            stdin: str | None = None) -> subprocess.CompletedProcess:
        proc = subprocess.run(["git", *args], cwd=cwd or self.root, input=stdin, capture_output=True,
                              text=True, encoding="utf-8", errors="replace")
        if check and proc.returncode != 0:
            raise OrchestratorError(f"git {' '.join(args)}: {proc.stderr.strip() or proc.stdout.strip()}")
        return proc

    def _branch_exists(self, branch: str) -> bool:
        return self.git("rev-parse", "--verify", "--quiet", f"refs/heads/{branch}", check=False).returncode == 0

    def _merged(self, sha: str | None) -> bool:
        base = self.config["base_branch"]
        return bool(sha) and self.git("merge-base", "--is-ancestor", sha, base, check=False).returncode == 0

    # --- задачи ---

    def worktree_path(self, task_id: str) -> Path:
        return self.root / self.config["worktrees_dir"] / task_id

    def branch_name(self, task: Task) -> str:
        return f"{task.type}/{task.agent}-{task.id}"

    def load_tasks(self) -> dict[str, Task]:
        tasks: dict[str, Task] = {}
        folder = self.root / TASKS_DIR
        for path in sorted(folder.glob("*.md")) if folder.is_dir() else []:
            if path.name.startswith("_") or path.name.lower() == "readme.md":
                continue
            task = self._parse_task(path)
            tasks[task.id] = task
        return tasks

    def _parse_task(self, path: Path) -> Task:
        task = Task(id=path.stem, path=path)
        text = path.read_text(encoding="utf-8").replace("\r\n", "\n")
        try:
            meta = parse_frontmatter(text)
        except ValueError as exc:
            task.errors.append(str(exc))
            return task
        if meta is None:
            task.errors.append("нет frontmatter")
            return task
        task.body = text.split("\n---\n", 1)[1].strip() if "\n---\n" in text else ""
        task.title = str(meta.get("title") or "")
        task.status = str(meta.get("status") or "")
        task.agent = str(meta.get("agent") or "")
        task.type = str(meta.get("type") or "")
        task.depends_on = meta.get("depends_on") if isinstance(meta.get("depends_on"), list) else []
        task.files = meta.get("files") if isinstance(meta.get("files"), list) else []

        if meta.get("id") != path.stem:
            task.errors.append(f"id '{meta.get('id')}' должен совпадать с именем файла '{path.stem}'")
        if not ID_RE.match(path.stem):
            task.errors.append("id должен соответствовать a-z0-9-")
        if not task.title:
            task.errors.append("не заполнен title")
        if task.status not in TASK_STATUSES:
            task.errors.append(f"status должен быть одним из {sorted(TASK_STATUSES)}")
        if task.type not in TASK_TYPES:
            task.errors.append(f"type должен быть одним из {sorted(TASK_TYPES)}")
        if not task.files:
            task.errors.append("список files пуст: агенту нечего разрешить менять")
        try:
            task.max_attempts = int(meta.get("max_attempts", 2))
            if not 1 <= task.max_attempts <= MAX_ATTEMPTS_LIMIT:
                raise ValueError
        except (TypeError, ValueError):
            task.errors.append(f"max_attempts должен быть целым от 1 до {MAX_ATTEMPTS_LIMIT}")
        agent = self.registry.get(task.agent)
        if agent is None:
            task.errors.append(f"агент '{task.agent}' не найден в agents/registry.json")
        elif agent.get("status") != "verified":
            task.errors.append(f"агент '{task.agent}' не проверен (нужен status: verified в реестре)")
        elif task.agent not in self.config["agents"]:
            task.errors.append(f"для агента '{task.agent}' нет команды в agents/orchestrator.json")
        rel_path = path.relative_to(self.root).as_posix()
        base = self.config["base_branch"]
        if self.git("cat-file", "-e", f"{base}:{rel_path}", check=False).returncode != 0:
            task.errors.append(f"файл задачи не закоммичен в {base} (worktree создаётся от {base})")
        return task

    def _latest_runs(self) -> dict[str, dict]:
        conn = connect(self.db)
        try:
            rows = conn.execute("SELECT * FROM orchestrator_runs WHERE status != 'cancelled' "
                                "ORDER BY started_at, rowid").fetchall()
        finally:
            conn.close()
        return {row["task_id"]: dict(row) for row in rows}

    def task_states(self) -> dict[str, tuple[str, str]]:
        """Состояние каждой задачи: invalid | running | failed | review | done | draft | cancelled |
        blocked | ready — и пояснение."""
        tasks = self.load_tasks()
        runs = self._latest_runs()
        states: dict[str, tuple[str, str]] = {}
        unmerged: dict[str, list[str]] = {}

        for task in tasks.values():
            run = runs.get(task.id)
            if task.errors:
                states[task.id] = ("invalid", "; ".join(task.errors))
            elif run and run["status"] == "running":
                states[task.id] = ("running", f"запуск {run['id']} не завершён (если процесс упал — reset)")
            elif run and run["status"] == "failed":
                states[task.id] = ("failed", f"ветка {run['branch']}; см. {run['log_path']}")
            elif run and run["status"] == "succeeded":
                if self._merged(run["commit_sha"]):
                    states[task.id] = ("done", f"влита в {self.config['base_branch']}")
                else:
                    states[task.id] = ("review", f"ждёт ревью и merge ветки {run['branch']}")
                    unmerged[task.id] = json.loads(run["changed_files"] or "[]")
            elif task.status in ("draft", "cancelled"):
                states[task.id] = (task.status, "")

        for task in tasks.values():
            if task.id in states:
                continue
            missing = [d for d in task.depends_on if d not in tasks]
            waiting = [d for d in task.depends_on if d in tasks and states.get(d, ("",))[0] != "done"]
            overlap = [tid for tid, files in unmerged.items() if any(task.allows(f) for f in files)]
            if missing:
                states[task.id] = ("invalid", f"неизвестные зависимости: {', '.join(missing)}")
            elif waiting:
                states[task.id] = ("blocked", f"ждёт merge задач: {', '.join(waiting)}")
            elif overlap:
                states[task.id] = ("blocked", f"пересекается по файлам с невлитыми задачами: {', '.join(overlap)}")
            else:
                states[task.id] = ("ready", "")
        return states

    def next_ready(self, task_id: str | None = None) -> Task | None:
        states = self.task_states()
        tasks = self.load_tasks()
        if task_id is not None:
            if task_id not in tasks:
                raise OrchestratorError(f"задача '{task_id}' не найдена в tasks/")
            state, reason = states[task_id]
            if state != "ready":
                raise OrchestratorError(f"задача '{task_id}' не готова к запуску: {state} {reason}".strip())
            return tasks[task_id]
        for tid in sorted(tasks):
            if states[tid][0] == "ready":
                return tasks[tid]
        return None

    # --- выполнение ---

    def _command(self, args: list[str]) -> list[str]:
        cmd = [sys.executable if a == "{python}" else a for a in args]
        resolved = shutil.which(cmd[0])
        if resolved is None and not Path(cmd[0]).is_file():
            raise OrchestratorError(f"команда не найдена: {cmd[0]}")
        return [resolved or cmd[0], *cmd[1:]]

    def build_prompt(self, task: Task, branch: str, feedback: str = "") -> str:
        checks = "\n".join("  " + _display(c) for c in self.config["checks"])
        files = "\n".join(f"  - {f}" for f in task.files)
        prompt = f"""Ты работаешь в проекте K-Life AI как агент `{task.agent}` под управлением оркестратора.
Текущая папка — отдельный git worktree, ветка `{branch}`.

Сначала прочитай AGENTS.md и следуй правилам проекта (knowledge/agents/rules.md).

Ограничения оркестратора:
- Меняй только файлы, подходящие под шаблоны:
{files}
- Не выполняй git commit, push, merge и не переключай ветки: коммит сделает оркестратор,
  а push и merge — только владелец проекта.
- Не используй сеть и не добавляй зависимости без указания в задаче.
- После твоей работы оркестратор сам запустит проверки (запускать их самому не нужно,
  при ошибках ты получишь их вывод и ещё попытку):
{checks}
- В конце кратко напиши: что сделано, что не проверено.

## Задача `{task.id}`: {task.title}

{task.body}
"""
        if feedback:
            prompt += f"\n## Результат предыдущей попытки — исправь\n\n{feedback}\n"
        return prompt

    def changed_files(self, worktree: Path) -> list[str]:
        out = self.git("status", "--porcelain=v1", "-z", "-uall", cwd=worktree).stdout
        tokens = out.split("\0")
        files: set[str] = set()
        i = 0
        while i < len(tokens):
            entry = tokens[i]
            i += 1
            if len(entry) < 4:
                continue
            files.add(entry[3:])
            if entry[0] in "RC":  # у переименования следующий токен — старый путь
                files.add(tokens[i])
                i += 1
        return sorted(files)

    def _run_checks(self, worktree: Path, log) -> str:
        failures = []
        for check in self.config["checks"]:
            cmd = self._command(check)
            proc = subprocess.run(cmd, cwd=worktree, capture_output=True, text=True,
                                  encoding="utf-8", errors="replace")
            output = (proc.stdout or "") + (proc.stderr or "")
            log.write(f"\n### Проверка: {_display(check)} -> код {proc.returncode}\n{output}\n")
            if proc.returncode != 0:
                failures.append(f"$ {_display(check)} (код {proc.returncode})\n{_tail(output, TAIL // 2)}")
        return "\n\n".join(failures)

    def _update_run(self, run_id: str, **fields) -> None:
        conn = connect(self.db)
        try:
            with conn:
                cols = ", ".join(f"{k} = ?" for k in fields)
                conn.execute(f"UPDATE orchestrator_runs SET {cols} WHERE id = ?", (*fields.values(), run_id))
        finally:
            conn.close()

    def run_task(self, task: Task, dry_run: bool = False) -> RunResult:
        state, reason = self.task_states().get(task.id, ("invalid", "задача не найдена"))
        if state != "ready":
            raise OrchestratorError(f"задача '{task.id}' не готова к запуску: {state} {reason}".strip())
        branch = self.branch_name(task)
        worktree = self.worktree_path(task.id)
        agent_cfg = self.config["agents"][task.agent]
        if dry_run:
            return RunResult(task.id, "dry-run", branch, summary=(
                f"ветка {branch} от {self.config['base_branch']}, worktree {worktree}\n"
                f"агент: {' '.join(agent_cfg['command'])}\n\n" + self.build_prompt(task, branch)))
        if worktree.exists():
            raise OrchestratorError(f"папка {worktree} уже существует — выполните reset {task.id}")
        if self._branch_exists(branch):
            raise OrchestratorError(f"ветка {branch} уже существует — выполните reset {task.id}")
        command = self._command(agent_cfg["command"])

        worktree.parent.mkdir(parents=True, exist_ok=True)
        self.git("worktree", "add", "-q", "-b", branch, str(worktree), self.config["base_branch"])
        run_id = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%SZ") + "-" + uuid.uuid4().hex[:6]
        logs_dir = self.root / self.config["logs_dir"]
        logs_dir.mkdir(parents=True, exist_ok=True)
        log_path = logs_dir / f"{run_id}-{task.id}.log"
        conn = connect(self.db)
        try:
            with conn:
                conn.execute("INSERT INTO orchestrator_runs (id, task_id, agent_id, branch, worktree, log_path) "
                             "VALUES (?, ?, ?, ?, ?, ?)", (run_id, task.id, task.agent, branch, str(worktree),
                                                           log_path.relative_to(self.root).as_posix()))
        finally:
            conn.close()

        feedback, agent_output, changed, attempt, success = "", "", [], 0, False
        with log_path.open("w", encoding="utf-8") as log:
            for attempt in range(1, task.max_attempts + 1):
                prompt = self.build_prompt(task, branch, feedback)
                log.write(f"## Попытка {attempt}\n\n### Промпт\n{prompt}\n")
                env = {**os.environ, **self.extra_env, "KLIFE_TASK_ID": task.id, "KLIFE_ATTEMPT": str(attempt)}
                try:
                    proc = subprocess.run(command, cwd=worktree, input=prompt, capture_output=True, text=True,
                                          encoding="utf-8", errors="replace", env=env,
                                          timeout=agent_cfg.get("timeout_sec", 1800))
                except subprocess.TimeoutExpired:
                    feedback = f"Агент не уложился в {agent_cfg.get('timeout_sec', 1800)} с."
                    log.write(f"\n{feedback}\n")
                    continue
                agent_output = (proc.stdout or "") + (proc.stderr or "")
                log.write(f"\n### Вывод агента (код {proc.returncode})\n{agent_output}\n")
                log.flush()
                if proc.returncode != 0:
                    feedback = f"Агент завершился с кодом {proc.returncode}:\n{_tail(agent_output, TAIL // 2)}"
                    continue
                changed = self.changed_files(worktree)
                if not changed:
                    feedback = "Агент не изменил ни одного файла."
                    continue
                outside = [f for f in changed if not task.allows(f)]
                if outside:
                    feedback = ("Изменены файлы вне разрешённого списка (верни их в исходное состояние): "
                                + ", ".join(outside))
                    continue
                failures = self._run_checks(worktree, log)
                if failures:
                    feedback = "Проверки не пройдены:\n\n" + failures
                    continue
                success = True
                break

        if not success:
            summary = _tail(feedback)
            self._update_run(run_id, status="failed", attempts=attempt, summary=summary,
                             changed_files=json.dumps(changed, ensure_ascii=False),
                             finished_at=dt.datetime.now(dt.timezone.utc).isoformat())
            return RunResult(task.id, "failed", branch, attempt, None, changed, summary)

        summary = _tail(agent_output)
        self._write_handoff(task, branch, worktree, attempt, changed, summary)
        self.git("add", "-A", cwd=worktree)
        message = (f"{task.type}({task.id}): {task.title}\n\n"
                   f"Задача: tasks/{task.id}.md\nАгент: {task.agent}, попыток: {attempt}\n"
                   f"Проверки пройдены: {'; '.join(_display(c) for c in self.config['checks'])}\n\n"
                   f"Создано оркестратором (scripts/orchestrator.py), ожидает ревью владельца.\n")
        if agent_cfg.get("commit_trailer"):
            message += f"\n{agent_cfg['commit_trailer']}\n"
        self.git("commit", "-q", "-F", "-", cwd=worktree, stdin=message)
        sha = self.git("rev-parse", "HEAD", cwd=worktree).stdout.strip()
        self._update_run(run_id, status="succeeded", attempts=attempt, commit_sha=sha, summary=summary,
                         changed_files=json.dumps(changed, ensure_ascii=False),
                         finished_at=dt.datetime.now(dt.timezone.utc).isoformat())
        return RunResult(task.id, "succeeded", branch, attempt, sha, changed, summary)

    def _write_handoff(self, task: Task, branch: str, worktree: Path, attempts: int,
                       changed: list[str], summary: str) -> None:
        today = dt.date.today().isoformat()
        files = "\n".join(f"- `{f}`" for f in changed)
        checks = "\n".join(f"- `{_display(c)}` — пройдено" for c in self.config["checks"])
        text = f"""---
status: open
from: {task.agent}
to: owner
date: {today}
branch: {branch}
---

# {task.title}

## Цель задачи

См. `tasks/{task.id}.md`.

## Сделано

Изменённые файлы (попыток: {attempts}):

{files}

## Проверено

Оркестратор запустил проверки в worktree задачи:

{checks}

## Не проверено / риски

- Содержание изменений человеком не проверено.
- Ответ агента (может быть неточным, проверьте по файлам):

```text
{summary}
```

## Следующие шаги

1. Ревью ветки `{branch}`, затем push и Pull Request — по решению владельца.
"""
        path = worktree / "handoff" / f"{today}-{task.agent}-{task.id}.md"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8", newline="\n")

    def reset(self, task_id: str, force: bool = False) -> None:
        """Убирает worktree и ветку задачи, отменяет её запуски, чтобы задачу можно было запустить заново."""
        runs = self._latest_runs()
        run = runs.get(task_id)
        if run and run["status"] == "succeeded":
            if self._merged(run["commit_sha"]):
                raise OrchestratorError(f"задача '{task_id}' уже влита в {self.config['base_branch']}")
            if not force:
                raise OrchestratorError(f"у задачи '{task_id}' есть успешный невлитый результат в ветке "
                                        f"{run['branch']}; чтобы удалить его, добавьте --force")
        tasks = self.load_tasks()
        worktree = self.worktree_path(task_id)
        if worktree.exists():
            self.git("worktree", "remove", "--force", str(worktree))
        self.git("worktree", "prune")
        branches = {run["branch"]} if run else set()
        if task_id in tasks and tasks[task_id].type and tasks[task_id].agent:
            branches.add(self.branch_name(tasks[task_id]))
        for branch in branches:
            if self._branch_exists(branch):
                self.git("branch", "-D", branch)
        conn = connect(self.db)
        try:
            with conn:
                conn.execute("UPDATE orchestrator_runs SET status = 'cancelled' "
                             "WHERE task_id = ? AND status != 'cancelled'", (task_id,))
        finally:
            conn.close()


def _print_result(result: RunResult) -> None:
    print(f"[{result.status}] {result.task_id} -> ветка {result.branch}, попыток: {result.attempts}")
    if result.commit_sha:
        print(f"  коммит {result.commit_sha[:10]}; файлы: {', '.join(result.changed_files)}")
    if result.summary:
        print("  " + result.summary.replace("\n", "\n  "))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Оркестратор разработки K-Life AI (ADR-0004)")
    parser.add_argument("--db", help="путь к БД (по умолчанию data/k-life.db)")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("list", help="состояние задач")
    run_p = sub.add_parser("run", help="выполнить задачи")
    run_p.add_argument("--task", help="id конкретной задачи")
    run_p.add_argument("--all", action="store_true", help="выполнять, пока есть готовые задачи")
    run_p.add_argument("--dry-run", action="store_true", help="только показать план и промпт")
    reset_p = sub.add_parser("reset", help="убрать worktree и ветку задачи")
    reset_p.add_argument("task")
    reset_p.add_argument("--force", action="store_true", help="удалить и успешный невлитый результат")
    args = parser.parse_args(argv)

    try:
        orch = Orchestrator(ROOT, load_config(ROOT), db_path(args.db))
        if args.command == "list":
            tasks = orch.load_tasks()
            if not tasks:
                print("В tasks/ нет задач (шаблон: tasks/_template.md).")
            for tid, (state, reason) in sorted(orch.task_states().items()):
                print(f"{state:9} {tid:30} {tasks[tid].title}" + (f"\n          {reason}" if reason else ""))
            return 0
        if args.command == "reset":
            orch.reset(args.task, force=args.force)
            print(f"Задача {args.task}: worktree и ветка удалены, задачу можно запустить заново.")
            return 0
        failed = False
        while True:
            task = orch.next_ready(args.task)
            if task is None:
                print("Готовых к запуску задач нет.")
                break
            print(f"Запуск задачи {task.id} агентом {task.agent}…", flush=True)
            result = orch.run_task(task, dry_run=args.dry_run)
            _print_result(result)
            failed = failed or result.status == "failed"
            if args.task or args.dry_run or not args.all:
                break
        print("Push и Pull Request не выполнялись: проверьте ветки и решите сами.")
        return 1 if failed else 0
    except OrchestratorError as exc:
        print(f"ОШИБКА: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
