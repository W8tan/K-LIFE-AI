"""Создаёт или обновляет локальную SQLite-БД, применяя новые миграции из db/migrations/.

Использование:  uv run python scripts/db_init.py [--db путь]
Повторный запуск безопасен: уже применённые миграции пропускаются.
"""
from __future__ import annotations

import argparse
import sys

from kb_common import connect, db_path, file_hash, migration_files

BOOTSTRAP = """
CREATE TABLE IF NOT EXISTS schema_migrations (
    version    INTEGER PRIMARY KEY,
    name       TEXT NOT NULL,
    checksum   TEXT NOT NULL,
    applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
"""


def init_db(path) -> list[str]:
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = connect(path)
    applied_now = []
    try:
        conn.executescript(BOOTSTRAP)
        applied = {r["version"]: r["checksum"] for r in conn.execute("SELECT version, checksum FROM schema_migrations")}
        for version, name, file in migration_files():
            checksum = file_hash(file)
            if version in applied:
                if applied[version] != checksum:
                    raise RuntimeError(f"миграция {file.name} изменена после применения — создайте новую миграцию")
                continue
            sql = file.read_text(encoding="utf-8")
            # Миграция и запись о ней — в одной транзакции.
            conn.executescript(f"BEGIN;\n{sql}\nINSERT INTO schema_migrations (version, name, checksum) "
                               f"VALUES ({version}, '{name}', '{checksum}');\nCOMMIT;")
            applied_now.append(file.name)
    except Exception:
        if conn.in_transaction:
            conn.rollback()
        raise
    finally:
        conn.close()
    return applied_now


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", help="путь к файлу БД (по умолчанию data/k-life.db)")
    args = parser.parse_args()
    path = db_path(args.db)
    try:
        applied = init_db(path)
    except Exception as exc:  # noqa: BLE001
        print(f"ОШИБКА: {exc}", file=sys.stderr)
        return 1
    print(f"БД: {path}")
    print("Применены миграции: " + (", ".join(applied) if applied else "нет новых"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
