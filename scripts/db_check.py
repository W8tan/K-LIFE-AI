"""Проверяет целостность локальной SQLite-БД.

Проверки: PRAGMA integrity_check, внешние ключи, соответствие применённых миграций файлам
(включая контрольные суммы) и актуальность индекса knowledge/.

Использование:  uv run python scripts/db_check.py [--db путь] [--strict]
Код возврата 1 — есть ошибки (или предупреждения при --strict).
"""
from __future__ import annotations

import argparse
import sys

from kb_common import connect, db_path, file_hash, knowledge_files, migration_files, parse_frontmatter, rel


def check_db(path) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    if not path.exists():
        return [f"БД не найдена: {path}. Запустите scripts/db_init.py"], warnings
    conn = connect(path)
    try:
        result = conn.execute("PRAGMA integrity_check").fetchone()[0]
        if result != "ok":
            errors.append(f"integrity_check: {result}")
        fk = conn.execute("PRAGMA foreign_key_check").fetchall()
        if fk:
            errors.append(f"нарушения внешних ключей: {len(fk)} (таблицы: {sorted({r[0] for r in fk})})")

        has_meta = conn.execute(
            "SELECT 1 FROM sqlite_master WHERE type='table' AND name='schema_migrations'"
        ).fetchone()
        if not has_meta:
            errors.append("нет таблицы schema_migrations — БД не инициализирована через db_init.py")
            return errors, warnings
        applied = {r["version"]: r for r in conn.execute("SELECT version, name, checksum FROM schema_migrations")}
        files = {v: (n, p) for v, n, p in migration_files()}
        for version, (name, file) in files.items():
            if version not in applied:
                warnings.append(f"миграция {file.name} не применена — запустите db_init.py")
            elif applied[version]["checksum"] != file_hash(file):
                errors.append(f"миграция {file.name} изменена после применения")
        for version in applied:
            if version not in files:
                errors.append(f"в БД применена миграция {version}, файла которой нет")

        # Актуальность индекса knowledge/
        indexed = {r["id"]: r for r in conn.execute("SELECT id, path, content_hash FROM documents")}
        on_disk = {}
        for file in knowledge_files():
            meta = parse_frontmatter(file.read_text(encoding="utf-8")) or {}
            if meta.get("id"):
                on_disk[meta["id"]] = (rel(file), file_hash(file))
        for doc_id, (p, h) in on_disk.items():
            if doc_id not in indexed:
                warnings.append(f"документ не проиндексирован: {p}")
            elif indexed[doc_id]["content_hash"] != h or indexed[doc_id]["path"] != p:
                warnings.append(f"индекс устарел: {p}")
        for doc_id, row in indexed.items():
            if doc_id not in on_disk:
                warnings.append(f"в индексе есть удалённый документ: {row['path']}")
        if warnings and any("индекс" in w or "проиндексирован" in w for w in warnings):
            warnings.append("обновите индекс: uv run python scripts/kb_index.py")
    finally:
        conn.close()
    return errors, warnings


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", help="путь к файлу БД (по умолчанию data/k-life.db)")
    parser.add_argument("--strict", action="store_true", help="считать предупреждения ошибками")
    args = parser.parse_args()
    path = db_path(args.db)
    errors, warnings = check_db(path)
    for w in warnings:
        print(f"ПРЕДУПРЕЖДЕНИЕ: {w}")
    for e in errors:
        print(f"ОШИБКА: {e}")
    if errors or (args.strict and warnings):
        return 1
    print(f"OK: {path} — целостность в порядке" + (" (есть предупреждения)" if warnings else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
