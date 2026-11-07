"""Тесты оркестратора разработки (ADR-0004) с подставным агентом — без реальных моделей и токенов.

Запуск:  uv run python -m unittest discover -s tests
"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
import textwrap
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import orchestrator  # noqa: E402
from kb_common import connect  # noqa: E402

# Подставной агент: читает промпт из stdin и ведёт себя по переменной FAKE_MODE.
FAKE_AGENT = textwrap.dedent('''
    import os, sys
    from pathlib import Path
    prompt = sys.stdin.read()
    if os.environ.get("FAKE_ARGS_FILE"):
        Path(os.environ["FAKE_ARGS_FILE"]).write_text(" ".join(sys.argv[1:]), encoding="utf-8")
    Path("prompt-seen.txt").write_text(prompt, encoding="utf-8") if os.environ.get("FAKE_SAVE_PROMPT") else None
    mode = os.environ.get("FAKE_MODE", "ok")
    attempt = int(os.environ["KLIFE_ATTEMPT"])
    if mode == "ok":
        Path("docs").mkdir(exist_ok=True)
        Path("docs/result.md").write_text("готово\\n", encoding="utf-8")
    elif mode == "out_of_scope":
        Path("docs").mkdir(exist_ok=True)
        Path("docs/result.md").write_text("готово\\n", encoding="utf-8")
        Path("README.md").write_text("чужой файл\\n", encoding="utf-8")
    elif mode == "fix_on_retry":
        Path("docs").mkdir(exist_ok=True)
        text = "готово\\n" if attempt >= 2 and "ПРОВЕРКА_НЕ_ПРОЙДЕНА" in prompt else "BAD\\n"
        Path("docs/result.md").write_text(text, encoding="utf-8")
    elif mode == "nothing":
        pass
    elif mode == "crash":
        sys.exit(3)
    print(f"Итог агента: режим {mode}, попытка {attempt}")
''')

# Проверка: docs/result.md не должен содержать BAD.
CHECK = ("import sys; from pathlib import Path; p = Path('docs/result.md'); "
         "bad = p.exists() and 'BAD' in p.read_text(encoding='utf-8'); "
         "print('ПРОВЕРКА_НЕ_ПРОЙДЕНА' if bad else 'ok'); sys.exit(1 if bad else 0)")


# Подготовка (setup): считает свои запуски во внешнем файле.
SETUP = ("from pathlib import Path; p = Path(r'{counter}'); "
         "p.write_text(str(int(p.read_text()) + 1 if p.exists() else 1))")

# Проверка, которая оставляет в worktree побочный файл (как сборка .next/): его нельзя коммитить.
ARTIFACT_CHECK = "from pathlib import Path; Path('build-output.txt').write_text('x')"


def git(cwd: Path, *args: str) -> str:
    return subprocess.run(["git", *args], cwd=cwd, check=True, capture_output=True, text=True,
                          encoding="utf-8").stdout.strip()


def task_md(task_id: str, *, status: str = "ready", agent: str = "fake", deps=(), files=("docs/*",),
            attempts: int = 2, checks=None, profile: str | None = None) -> str:
    dep_lines = "".join(f"  - {d}\n" for d in deps)
    file_lines = "".join(f"  - {f}\n" for f in files)
    extra = ""
    if checks is not None:
        extra += "checks:\n" + "".join(f"  - {c}\n" for c in checks)
    if profile is not None:
        extra += f"profile: {profile}\n"
    return (f"---\nid: {task_id}\ntitle: Задача {task_id}\nstatus: {status}\nagent: {agent}\ntype: docs\n"
            f"depends_on:\n{dep_lines}files:\n{file_lines}{extra}max_attempts: {attempts}\n---\n\n"
            f"## Цель\n\nТекст {task_id}.\n")


@unittest.skipUnless(shutil.which("git"), "git не найден")
class OrchestratorTests(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.root = self.tmp / "repo"
        self.root.mkdir()
        agent_file = self.tmp / "fake_agent.py"
        agent_file.write_text(FAKE_AGENT, encoding="utf-8")
        (self.root / "agents").mkdir()
        (self.root / "tasks").mkdir()
        (self.root / "handoff").mkdir()
        (self.root / ".gitignore").write_text("data/\n", encoding="utf-8")
        (self.root / "README.md").write_text("repo\n", encoding="utf-8")
        (self.root / "agents" / "registry.json").write_text(json.dumps({"agents": [
            {"id": "fake", "status": "verified", "branch_prefix": "fake", "instructions": ["AGENTS.md"]},
            {"id": "draft-agent", "status": "unverified", "branch_prefix": "draft", "instructions": ["AGENTS.md"]},
        ]}), encoding="utf-8")
        git(self.root, "init", "-q", "-b", "main")
        git(self.root, "config", "user.email", "test@example.org")
        git(self.root, "config", "user.name", "Test")
        git(self.root, "config", "core.autocrlf", "false")
        git(self.root, "add", "-A")
        git(self.root, "commit", "-q", "-m", "init")
        self.config = {
            "base_branch": "main",
            "worktrees_dir": "data/worktrees",
            "logs_dir": "data/orchestrator/logs",
            "check_sets": {
                "default": {"checks": [["{python}", "-c", CHECK]]},
                "strict": {"checks": [["{python}", "-c", "print('STRICT_FAIL'); raise SystemExit(1)"]]},
                "with-setup": {
                    "setup": [["{python}", "-c", SETUP.format(counter=str(self.tmp / "setup-count.txt"))]],
                    "checks": [["{python}", "-c", CHECK]]},
                "broken-setup": {"setup": [["{python}", "-c", "print('SETUP_BROKEN'); raise SystemExit(2)"]],
                                 "checks": [["{python}", "-c", CHECK]]},
                "makes-artifact": {"checks": [["{python}", "-c", ARTIFACT_CHECK]]},
            },
            "agents": {"fake": {"command": [sys.executable, str(agent_file)], "timeout_sec": 60,
                                "commit_trailer": "Co-Authored-By: Fake <fake@example.org>",
                                "profiles": {"default": {"args": ["--profile-default"]},
                                             "content": {"args": ["--profile-content"],
                                                         "prompt_note": "Разрешено читать только сайты: example.go.kr"}}},
                       "draft-agent": {"command": [sys.executable, str(agent_file)]}},
        }
        self.db = self.tmp / "test.db"

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def add_task(self, task_id: str, commit: bool = True, **kw) -> None:
        (self.root / "tasks" / f"{task_id}.md").write_text(task_md(task_id, **kw), encoding="utf-8")
        if commit:
            git(self.root, "add", "-A")
            git(self.root, "commit", "-q", "-m", f"task {task_id}")

    def orch(self, env: dict | None = None) -> orchestrator.Orchestrator:
        return orchestrator.Orchestrator(self.root, self.config, self.db, extra_env=env or {})

    # --- задачи и состояния ---

    def test_template_and_readme_are_not_tasks(self):
        (self.root / "tasks" / "_template.md").write_text(task_md("short-task-id"), encoding="utf-8")
        self.add_task("t1")
        self.assertEqual(list(self.orch().load_tasks()), ["t1"])

    def test_invalid_task_reported(self):
        (self.root / "tasks" / "Bad_ID.md").write_text(task_md("Bad_ID", files=()), encoding="utf-8")
        state, reason = self.orch().task_states()["Bad_ID"]
        self.assertEqual(state, "invalid")
        self.assertIn("files", reason)

    def test_unverified_agent_not_runnable(self):
        self.add_task("t1", agent="draft-agent")
        state, reason = self.orch().task_states()["t1"]
        self.assertEqual(state, "invalid")
        self.assertIn("verified", reason)

    def test_draft_task_not_selected(self):
        self.add_task("t1", status="draft")
        self.assertIsNone(self.orch().next_ready())

    def test_dependency_blocks_until_merged(self):
        self.add_task("a")
        self.add_task("b", deps=["a"])
        o = self.orch({"FAKE_MODE": "ok"})
        self.assertEqual(o.task_states()["b"][0], "blocked")
        self.assertEqual(o.next_ready().id, "a")
        result = o.run_task(o.load_tasks()["a"])
        self.assertEqual(result.status, "succeeded")
        self.assertEqual(o.task_states()["a"][0], "review")
        self.assertEqual(o.task_states()["b"][0], "blocked")
        git(self.root, "merge", "-q", "--no-ff", "-m", "merge a", result.branch)
        self.assertEqual(o.task_states()["a"][0], "done")
        self.assertEqual(o.next_ready().id, "b")

    def test_overlapping_unmerged_task_blocks(self):
        self.add_task("a")
        self.add_task("b")
        o = self.orch({"FAKE_MODE": "ok"})
        o.run_task(o.load_tasks()["a"])
        state, reason = o.task_states()["b"]
        self.assertEqual(state, "blocked")
        self.assertIn("a", reason)

    # --- выполнение ---

    def test_successful_run_commits_on_branch_with_handoff(self):
        self.add_task("t1")
        o = self.orch({"FAKE_MODE": "ok", "FAKE_SAVE_PROMPT": ""})
        result = o.run_task(o.load_tasks()["t1"])
        self.assertEqual(result.status, "succeeded", result.summary)
        self.assertEqual(result.branch, "docs/fake-t1")
        self.assertEqual(result.changed_files, ["docs/result.md"])
        files = git(self.root, "show", "--name-only", "--format=", result.branch).splitlines()
        self.assertIn("docs/result.md", files)
        self.assertTrue(any(f.startswith("handoff/") and f.endswith("-fake-t1.md") for f in files))
        message = git(self.root, "log", "-1", "--format=%B", result.branch)
        self.assertTrue(message.startswith("docs(t1): Задача t1"))
        self.assertIn("Co-Authored-By: Fake", message)
        self.assertNotIn("{python}", message)
        self.assertEqual(git(self.root, "branch", "--show-current"), "main", "основная папка не меняет ветку")
        self.assertEqual(git(self.root, "status", "--porcelain"), "", "основная папка остаётся чистой")
        row = connect(self.db).execute("SELECT * FROM orchestrator_runs").fetchone()
        self.assertEqual((row["status"], row["attempts"], row["commit_sha"]),
                         ("succeeded", 1, git(self.root, "rev-parse", result.branch)))

    def test_prompt_contains_task_and_rules(self):
        self.add_task("t1")
        o = self.orch({"FAKE_MODE": "nothing", "FAKE_SAVE_PROMPT": "1"})
        o.run_task(o.load_tasks()["t1"])
        prompt = (o.worktree_path("t1") / "prompt-seen.txt").read_text(encoding="utf-8")
        self.assertIn("AGENTS.md", prompt)
        self.assertIn("Текст t1.", prompt)
        self.assertIn("docs/*", prompt)
        self.assertIn("push", prompt)
        self.assertNotIn("{python}", prompt)
        self.assertIn("запускать их самому не нужно", prompt)

    def test_out_of_scope_change_fails(self):
        self.add_task("t1", attempts=1)
        o = self.orch({"FAKE_MODE": "out_of_scope"})
        result = o.run_task(o.load_tasks()["t1"])
        self.assertEqual(result.status, "failed")
        self.assertIn("README.md", result.summary)
        self.assertEqual(o.task_states()["t1"][0], "failed")
        self.assertEqual(git(self.root, "rev-parse", "main"), git(self.root, "rev-parse", result.branch),
                         "при провале коммит не создаётся")

    def test_no_changes_fails(self):
        self.add_task("t1", attempts=1)
        o = self.orch({"FAKE_MODE": "nothing"})
        self.assertEqual(o.run_task(o.load_tasks()["t1"]).status, "failed")

    def test_agent_crash_fails(self):
        self.add_task("t1", attempts=1)
        o = self.orch({"FAKE_MODE": "crash"})
        result = o.run_task(o.load_tasks()["t1"])
        self.assertEqual(result.status, "failed")
        self.assertIn("3", result.summary)

    def test_failed_checks_retried_with_feedback(self):
        self.add_task("t1", attempts=2)
        o = self.orch({"FAKE_MODE": "fix_on_retry"})
        result = o.run_task(o.load_tasks()["t1"])
        self.assertEqual(result.status, "succeeded", result.summary)
        self.assertEqual(result.attempts, 2)

    def test_failed_checks_exhaust_attempts(self):
        self.add_task("t1", attempts=1)
        o = self.orch({"FAKE_MODE": "fix_on_retry"})
        result = o.run_task(o.load_tasks()["t1"])
        self.assertEqual(result.status, "failed")
        self.assertIn("ПРОВЕРКА_НЕ_ПРОЙДЕНА", result.summary)

    def test_task_must_be_committed_in_base(self):
        self.add_task("t1", commit=False)
        state, reason = self.orch().task_states()["t1"]
        self.assertEqual(state, "invalid")
        self.assertIn("main", reason)

    def test_dry_run_changes_nothing(self):
        self.add_task("t1")
        o = self.orch({"FAKE_MODE": "ok"})
        result = o.run_task(o.load_tasks()["t1"], dry_run=True)
        self.assertEqual(result.status, "dry-run")
        self.assertFalse(o.worktree_path("t1").exists())
        self.assertNotIn("docs/fake-t1", git(self.root, "branch", "--list"))
        self.assertEqual(o.task_states()["t1"][0], "ready")

    def test_reset_failed_task_allows_rerun(self):
        self.add_task("t1", attempts=1)
        self.orch({"FAKE_MODE": "nothing"}).run_task(self.orch().load_tasks()["t1"])
        o = self.orch({"FAKE_MODE": "ok"})
        o.reset("t1")
        self.assertFalse(o.worktree_path("t1").exists())
        self.assertEqual(o.task_states()["t1"][0], "ready")
        self.assertEqual(o.run_task(o.load_tasks()["t1"]).status, "succeeded")

    def test_reset_succeeded_requires_force(self):
        self.add_task("t1")
        o = self.orch({"FAKE_MODE": "ok"})
        o.run_task(o.load_tasks()["t1"])
        with self.assertRaises(orchestrator.OrchestratorError):
            o.reset("t1")
        o.reset("t1", force=True)
        self.assertEqual(o.task_states()["t1"][0], "ready")

    def test_never_pushes(self):
        self.add_task("t1")
        bare = self.tmp / "remote.git"
        git(self.tmp, "init", "-q", "--bare", str(bare))
        git(self.root, "remote", "add", "origin", str(bare))
        o = self.orch({"FAKE_MODE": "ok"})
        o.run_task(o.load_tasks()["t1"])
        self.assertEqual(git(bare, "branch", "--list"), "", "оркестратор не должен ничего отправлять в remote")


    # --- наборы проверок, подготовка, профили ---

    def test_task_uses_its_check_sets(self):
        self.add_task("t1", checks=["default", "strict"], attempts=1)
        o = self.orch({"FAKE_MODE": "ok"})
        result = o.run_task(o.load_tasks()["t1"])
        self.assertEqual(result.status, "failed")
        self.assertIn("STRICT_FAIL", result.summary)

    def test_default_check_set_when_not_specified(self):
        self.add_task("t1")
        o = self.orch({"FAKE_MODE": "ok"})
        self.assertEqual(o.task_check_sets(o.load_tasks()["t1"]), ["default"])
        self.assertEqual(o.run_task(o.load_tasks()["t1"]).status, "succeeded")

    def test_unknown_check_set_or_profile_is_invalid(self):
        self.add_task("t1", checks=["nope"])
        self.add_task("t2", profile="nope")
        states = self.orch().task_states()
        self.assertEqual(states["t1"][0], "invalid")
        self.assertIn("nope", states["t1"][1])
        self.assertEqual(states["t2"][0], "invalid")
        self.assertIn("nope", states["t2"][1])

    def test_setup_runs_once_before_agent(self):
        self.add_task("t1", checks=["with-setup"], attempts=2)
        o = self.orch({"FAKE_MODE": "fix_on_retry"})
        result = o.run_task(o.load_tasks()["t1"])
        self.assertEqual((result.status, result.attempts), ("succeeded", 2), result.summary)
        self.assertEqual((self.tmp / "setup-count.txt").read_text(), "1")

    def test_setup_failure_fails_without_running_agent(self):
        self.add_task("t1", checks=["broken-setup"])
        args_file = self.tmp / "args.txt"
        o = self.orch({"FAKE_MODE": "ok", "FAKE_ARGS_FILE": str(args_file)})
        result = o.run_task(o.load_tasks()["t1"])
        self.assertEqual((result.status, result.attempts), ("failed", 0))
        self.assertIn("SETUP_BROKEN", result.summary)
        self.assertFalse(args_file.exists(), "агент не должен запускаться после провала подготовки")

    def test_files_created_by_checks_are_not_committed(self):
        self.add_task("t1", checks=["makes-artifact"])
        o = self.orch({"FAKE_MODE": "ok"})
        result = o.run_task(o.load_tasks()["t1"])
        self.assertEqual(result.status, "succeeded", result.summary)
        files = git(self.root, "show", "--name-only", "--format=", result.branch).splitlines()
        self.assertIn("docs/result.md", files)
        self.assertNotIn("build-output.txt", files)

    def test_profile_args_and_prompt_note(self):
        self.add_task("t1", profile="content")
        self.add_task("t2", files=("other/*",))
        args_file = self.tmp / "args.txt"
        o = self.orch({"FAKE_MODE": "ok", "FAKE_ARGS_FILE": str(args_file), "FAKE_SAVE_PROMPT": "1"})
        o.run_task(o.load_tasks()["t1"])
        self.assertEqual(args_file.read_text(encoding="utf-8"), "--profile-content")
        prompt = (o.worktree_path("t1") / "prompt-seen.txt").read_text(encoding="utf-8")
        self.assertIn("example.go.kr", prompt)
        o.run_task(o.load_tasks()["t2"])
        self.assertEqual(args_file.read_text(encoding="utf-8"), "--profile-default")

    def test_dry_run_shows_profile_command(self):
        self.add_task("t1", profile="content")
        o = self.orch()
        summary = o.run_task(o.load_tasks()["t1"], dry_run=True).summary
        self.assertIn("--profile-content", summary)


class ConfigTests(unittest.TestCase):
    def test_project_config_is_valid(self):
        config = orchestrator.load_config(orchestrator.ROOT)
        self.assertEqual(orchestrator.validate_config(config), [])
        self.assertIn("claude-code", config["agents"])
        agent = config["agents"]["claude-code"]
        commands = [" ".join(agent["command"])] + [" ".join(p["args"]) for p in agent["profiles"].values()]
        for command in commands:
            self.assertNotIn("bypassPermissions", command)
            self.assertNotIn("dangerously", command)

    def test_project_config_sets_and_profiles(self):
        config = orchestrator.load_config(orchestrator.ROOT)
        self.assertIn("web", config["check_sets"])
        profiles = config["agents"]["claude-code"]["profiles"]
        self.assertEqual(set(profiles), {"default", "content"})
        default_args = profiles["default"]["args"]
        self.assertIn("WebFetch", default_args, "в обычном профиле интернет запрещён")
        content_args = profiles["content"]["args"]
        fetch_rules = [a for a in content_args if a.startswith("WebFetch")]
        self.assertTrue(fetch_rules)
        self.assertTrue(all(a.startswith("WebFetch(domain:") for a in fetch_rules),
                        "в профиле справочника — только конкретные домены")
        self.assertIn("WebSearch", content_args, "поиск по всему интернету запрещён и для справочника")

    def test_config_validation_errors(self):
        self.assertTrue(orchestrator.validate_config({"base_branch": "main", "worktrees_dir": "w",
                                                      "logs_dir": "l", "agents": {}, "check_sets": {}}))
        bad_profile = {"base_branch": "main", "worktrees_dir": "w", "logs_dir": "l",
                       "check_sets": {"default": {"checks": [["x"]]}},
                       "agents": {"a": {"command": ["x"], "profiles": {"content": {"args": []}}}}}
        self.assertTrue(any("default" in e for e in orchestrator.validate_config(bad_profile)))


if __name__ == "__main__":
    unittest.main()
