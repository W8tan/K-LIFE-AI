"""Индексирует документы knowledge/ в SQLite (таблицы documents, sources, document_sources).

Markdown остаётся источником истины: индекс полностью выводится из файлов и может быть
пересобран в любой момент. Документы, удалённые из knowledge/, удаляются из индекса.

Использование:  uv run python scripts/kb_index.py [--db путь]
"""
from __future__ import annotations

import argparse
import sys

from kb_common import connect, db_path, file_hash, knowledge_files, parse_frontmatter, rel, split_source


def index_knowledge(path) -> dict:
    if not path.exists():
        raise FileNotFoundError(f"БД не найдена: {path}. Сначала запустите scripts/db_init.py")
    conn = connect(path)
    stats = {"indexed": 0, "removed": 0, "skipped": []}
    try:
        with conn:  # одна транзакция на всю индексацию
            seen = set()
            for file in knowledge_files():
                meta = parse_frontmatter(file.read_text(encoding="utf-8"))
                if not meta or not meta.get("id"):
                    stats["skipped"].append(rel(file))
                    continue
                doc_id = meta["id"]
                seen.add(doc_id)
                conn.execute("DELETE FROM documents WHERE path = ? AND id <> ?", (rel(file), doc_id))
                conn.execute(
                    """INSERT INTO documents (id, path, title, status, doc_updated, content_hash)
                       VALUES (?, ?, ?, ?, ?, ?)
                       ON CONFLICT (id) DO UPDATE SET path = excluded.path, title = excluded.title,
                         status = excluded.status, doc_updated = excluded.doc_updated,
                         content_hash = excluded.content_hash
                       WHERE documents.content_hash <> excluded.content_hash OR documents.path <> excluded.path""",
                    (doc_id, rel(file), meta.get("title") or doc_id, meta.get("status"), meta.get("updated"),
                     file_hash(file)),
                )
                conn.execute("DELETE FROM document_sources WHERE document_id = ?", (doc_id,))
                for ref in meta.get("sources") or []:
                    kind, reference = split_source(ref)
                    conn.execute("INSERT OR IGNORE INTO sources (kind, reference) VALUES (?, ?)", (kind, reference))
                    source_id = conn.execute(
                        "SELECT id FROM sources WHERE kind = ? AND reference = ?", (kind, reference)
                    ).fetchone()["id"]
                    conn.execute("INSERT OR IGNORE INTO document_sources VALUES (?, ?)", (doc_id, source_id))
                stats["indexed"] += 1
            indexed_ids = [r["id"] for r in conn.execute("SELECT id FROM documents")]
            for doc_id in indexed_ids:
                if doc_id not in seen:
                    conn.execute("DELETE FROM documents WHERE id = ?", (doc_id,))
                    stats["removed"] += 1
            # Источники, на которые больше никто не ссылается.
            conn.execute(
                """DELETE FROM sources WHERE id NOT IN (SELECT source_id FROM document_sources)
                   AND id NOT IN (SELECT source_id FROM record_sources)"""
            )
    finally:
        conn.close()
    return stats


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", help="путь к файлу БД (по умолчанию data/k-life.db)")
    args = parser.parse_args()
    try:
        stats = index_knowledge(db_path(args.db))
    except Exception as exc:  # noqa: BLE001
        print(f"ОШИБКА: {exc}", file=sys.stderr)
        return 1
    print(f"Проиндексировано документов: {stats['indexed']}, удалено из индекса: {stats['removed']}")
    for s in stats["skipped"]:
        print(f"ПРОПУЩЕН (нет frontmatter/id): {s}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
