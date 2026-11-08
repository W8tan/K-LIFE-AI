"""Проверка согласованности проекта перед коммитом и PR.

Проверяет: обязательные файлы; frontmatter документов knowledge/; реестр агентов;
согласованность инструкций (CLAUDE.md -> AGENTS.md -> knowledge/agents/rules.md);
относительные ссылки в Markdown; типичные шаблоны секретов.

Использование:  uv run python scripts/validate.py
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from kb_common import (DATE_RE, ID_RE, REQUIRED_KEYS, ROOT, SOURCE_KINDS, STATUSES, knowledge_files,
                       migration_files, parse_frontmatter, rel)

REQUIRED_FILES = [
    "README.md", "AGENTS.md", "CLAUDE.md", ".gitignore", ".gitattributes",
    "knowledge/README.md", "knowledge/agents/rules.md", "agents/registry.json",
    "docs/architecture.md", "docs/knowledge-base.md", "docs/github-workflow.md", "docs/agent-workflow.md",
    "db/migrations/001_init.sql", "scripts/db_init.py", "scripts/db_check.py", "scripts/kb_index.py",
    "scripts/orchestrator.py", "agents/orchestrator.json", "tasks/_template.md", "docs/orchestrator.md",
]
SKIP_DIRS = {".git", "data", "node_modules", ".venv", "__pycache__", ".next", ".superpowers"}
TEXT_SUFFIXES = {".md", ".py", ".sql", ".json", ".txt", ".yml", ".yaml", ".toml", ".gitignore", ".gitattributes",
                 ".ts", ".tsx", ".js", ".mjs", ".css", ".example"}
SECRET_PATTERNS = {
    "GitHub-токен": re.compile(r"\bgh[opsur]_[A-Za-z0-9]{30,}"),
    "GitHub fine-grained токен": re.compile(r"\bgithub_pat_[A-Za-z0-9_]{40,}"),
    "OpenAI/Anthropic ключ": re.compile(r"\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{20,}"),
    "AWS ключ": re.compile(r"\bAKIA[0-9A-Z]{16}\b"),
    "Slack-токен": re.compile(r"\bxox[abpr]-[A-Za-z0-9-]{10,}"),
    "Приватный ключ": re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----"),
    "Google API-ключ": re.compile(r"\bAIza[0-9A-Za-z_-]{35}\b"),
    # Заполненный ключ Gemini в любом формате: GEMINI_API_KEY=<значение> (пустая строка из образца не считается).
    "Ключ Gemini в файле": re.compile(r"GEMINI_API_KEY[ \t]*=[ \t]*[\"']?[A-Za-z0-9_.\-]{20,}"),
}
LINK_RE = re.compile(r"\]\(([^)\s]+)\)")
REGISTRY_STATUSES = {"planned", "unverified", "verified"}


def project_files(suffixes: set[str] | None = None) -> list[Path]:
    out = []
    for p in ROOT.rglob("*"):
        if not p.is_file() or any(part in SKIP_DIRS for part in p.relative_to(ROOT).parts):
            continue
        name_suffix = p.suffix or p.name
        if suffixes is None or name_suffix in suffixes:
            out.append(p)
    return sorted(out)


def check_required(errors: list[str]) -> None:
    for f in REQUIRED_FILES:
        if not (ROOT / f).is_file():
            errors.append(f"нет обязательного файла: {f}")


def check_knowledge(errors: list[str]) -> int:
    ids: dict[str, str] = {}
    files = knowledge_files()
    for file in files:
        r = rel(file)
        try:
            meta = parse_frontmatter(file.read_text(encoding="utf-8"))
        except ValueError as exc:
            errors.append(f"{r}: {exc}")
            continue
        if meta is None:
            errors.append(f"{r}: нет frontmatter")
            continue
        for key in REQUIRED_KEYS:
            if key not in meta or meta[key] in (None, "", []):
                errors.append(f"{r}: не заполнено поле {key}")
        doc_id = meta.get("id") or ""
        if doc_id and not ID_RE.match(doc_id):
            errors.append(f"{r}: id '{doc_id}' должен соответствовать a-z0-9-")
        if doc_id in ids:
            errors.append(f"{r}: id '{doc_id}' уже используется в {ids[doc_id]}")
        ids[doc_id] = r
        if meta.get("status") and meta["status"] not in STATUSES:
            errors.append(f"{r}: неизвестный status '{meta['status']}'")
        if meta.get("updated") and not DATE_RE.match(str(meta["updated"])):
            errors.append(f"{r}: updated должен быть в формате ГГГГ-ММ-ДД")
        for src in meta.get("sources") or []:
            kind = src.partition(":")[0]
            if kind not in SOURCE_KINDS:
                errors.append(f"{r}: у источника '{src}' нет префикса ({', '.join(sorted(SOURCE_KINDS))})")
    return len(files)


def check_registry(errors: list[str]) -> int:
    path = ROOT / "agents" / "registry.json"
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        errors.append(f"agents/registry.json: {exc}")
        return 0
    seen = set()
    for agent in data.get("agents", []):
        aid = agent.get("id")
        if not aid or aid in seen:
            errors.append(f"agents/registry.json: пустой или повторяющийся id '{aid}'")
        seen.add(aid)
        if agent.get("status") not in REGISTRY_STATUSES:
            errors.append(f"agents/registry.json: {aid}: status должен быть одним из {sorted(REGISTRY_STATUSES)}")
        if agent.get("status") == "verified" and not agent.get("verified_at"):
            errors.append(f"agents/registry.json: {aid}: verified без verified_at")
        instr = agent.get("instructions") or []
        if "AGENTS.md" not in instr:
            errors.append(f"agents/registry.json: {aid}: инструкции должны включать AGENTS.md")
        for f in instr:
            if not (ROOT / f).is_file():
                errors.append(f"agents/registry.json: {aid}: файл инструкций не найден: {f}")
    return len(seen)


def check_instruction_chain(errors: list[str]) -> None:
    claude = (ROOT / "CLAUDE.md").read_text(encoding="utf-8") if (ROOT / "CLAUDE.md").exists() else ""
    agents = (ROOT / "AGENTS.md").read_text(encoding="utf-8") if (ROOT / "AGENTS.md").exists() else ""
    if "@AGENTS.md" not in claude:
        errors.append("CLAUDE.md должен импортировать общие правила строкой @AGENTS.md")
    if "knowledge/agents/rules.md" not in agents:
        errors.append("AGENTS.md должен ссылаться на knowledge/agents/rules.md")


def check_links(errors: list[str]) -> int:
    count = 0
    for file in project_files({".md"}):
        text = file.read_text(encoding="utf-8")
        text = re.sub(r"```.*?```", "", text, flags=re.S)  # игнорировать блоки кода
        for target in LINK_RE.findall(text):
            if re.match(r"^[a-z]+:", target) or target.startswith("#"):
                continue
            count += 1
            path = target.split("#", 1)[0]
            if path and not (file.parent / path).exists():
                errors.append(f"{rel(file)}: битая ссылка -> {target}")
    return count


def check_secrets(errors: list[str]) -> int:
    files = project_files(TEXT_SUFFIXES)
    for file in files:
        try:
            text = file.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        for label, pattern in SECRET_PATTERNS.items():
            if pattern.search(text):
                errors.append(f"{rel(file)}: похоже на секрет ({label})")
    return len(files)


def main() -> int:
    errors: list[str] = []
    check_required(errors)
    n_docs = check_knowledge(errors)
    n_agents = check_registry(errors)
    check_instruction_chain(errors)
    n_links = check_links(errors)
    n_scanned = check_secrets(errors)
    try:
        n_migrations = len(migration_files())
    except ValueError as exc:
        errors.append(str(exc))
        n_migrations = 0
    print(f"Документов knowledge/: {n_docs}; агентов в реестре: {n_agents}; миграций: {n_migrations}; "
          f"проверено ссылок: {n_links}; просканировано файлов на секреты: {n_scanned}")
    if errors:
        for e in errors:
            print(f"ОШИБКА: {e}")
        print(f"Итог: {len(errors)} ошибок")
        return 1
    print("Итог: OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
