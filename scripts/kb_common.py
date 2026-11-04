"""Общие функции для скриптов K-Life AI (только стандартная библиотека)."""
from __future__ import annotations

import hashlib
import os
import re
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KNOWLEDGE_DIR = ROOT / "knowledge"
MIGRATIONS_DIR = ROOT / "db" / "migrations"
DEFAULT_DB = ROOT / "data" / "k-life.db"

STATUSES = {"verified", "draft", "unverified", "deprecated"}
SOURCE_KINDS = {"file", "url", "doc", "person", "session", "other"}
REQUIRED_KEYS = ("id", "title", "status", "updated", "reviewed_by", "sources")
ID_RE = re.compile(r"^[a-z0-9][a-z0-9-]*$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
MIGRATION_RE = re.compile(r"^(\d{3})_([a-z0-9_]+)\.sql$")


def db_path(arg: str | None = None) -> Path:
    """Путь к БД: аргумент > переменная KLIFE_DB > data/k-life.db."""
    return Path(arg or os.environ.get("KLIFE_DB") or DEFAULT_DB)


def connect(path: Path) -> sqlite3.Connection:
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def file_hash(path: Path) -> str:
    """sha256 содержимого с нормализацией переводов строк (CRLF и LF дают одинаковый хеш)."""
    data = path.read_bytes().replace(b"\r\n", b"\n")
    return hashlib.sha256(data).hexdigest()


def parse_frontmatter(text: str) -> dict | None:
    """Разбирает простой YAML-frontmatter: `ключ: значение` и списки `  - элемент`.

    Возвращает None, если frontmatter отсутствует.
    """
    lines = text.replace("\r\n", "\n").split("\n")
    if not lines or lines[0].strip() != "---":
        return None
    meta: dict = {}
    current_list: str | None = None
    for line in lines[1:]:
        if line.strip() == "---":
            return meta
        if not line.strip():
            continue
        item = re.match(r"^\s+-\s+(.*)$", line)
        if item and current_list:
            meta[current_list].append(_unquote(item.group(1)))
            continue
        pair = re.match(r"^([A-Za-z_][A-Za-z0-9_]*):\s*(.*)$", line)
        if not pair:
            raise ValueError(f"не удалось разобрать строку frontmatter: {line!r}")
        key, value = pair.group(1), pair.group(2).strip()
        if value == "":
            meta[key] = []
            current_list = key
        else:
            meta[key] = None if value == "null" else _unquote(value)
            current_list = None
    raise ValueError("frontmatter не закрыт строкой ---")


def _unquote(value: str) -> str:
    value = value.strip()
    if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
        return value[1:-1]
    return value


def split_source(ref: str) -> tuple[str, str]:
    """'url:https://x' -> ('url', 'https://x'). Без известного префикса -> ('other', ref)."""
    kind, sep, rest = ref.partition(":")
    if sep and kind in SOURCE_KINDS and rest.strip():
        return kind, rest.strip()
    return "other", ref.strip()


def knowledge_files() -> list[Path]:
    """Все документы базы знаний, кроме шаблонов."""
    return sorted(
        p for p in KNOWLEDGE_DIR.rglob("*.md") if "_templates" not in p.relative_to(KNOWLEDGE_DIR).parts
    )


def rel(path: Path) -> str:
    return path.resolve().relative_to(ROOT).as_posix()


def migration_files() -> list[tuple[int, str, Path]]:
    result = []
    for p in sorted(MIGRATIONS_DIR.glob("*.sql")):
        m = MIGRATION_RE.match(p.name)
        if not m:
            raise ValueError(f"неверное имя миграции: {p.name} (ожидается NNN_name.sql)")
        result.append((int(m.group(1)), m.group(2), p))
    versions = [v for v, _, _ in result]
    if len(versions) != len(set(versions)):
        raise ValueError("повторяющиеся номера миграций")
    return result
