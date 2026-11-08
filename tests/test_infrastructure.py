"""Тесты локальной инфраструктуры: запуск  uv run python -m unittest discover -s tests"""
from __future__ import annotations

import io
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import time
import unittest
from contextlib import redirect_stdout
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import db_check  # noqa: E402
import db_init  # noqa: E402
import kb_index  # noqa: E402
import validate  # noqa: E402
from kb_common import ROOT, connect, knowledge_files, parse_frontmatter  # noqa: E402


class DatabaseTests(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.db = self.tmp / "test.db"
        db_init.init_db(self.db)

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_init_creates_schema_and_is_idempotent(self):
        conn = connect(self.db)
        tables = {r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        conn.close()
        self.assertTrue({"schema_migrations", "documents", "sources", "records",
                         "document_sources", "record_sources"} <= tables)
        self.assertEqual(db_init.init_db(self.db), [], "повторный запуск не должен применять миграции")

    def test_check_constraint_rejects_bad_status(self):
        conn = connect(self.db)
        with self.assertRaises(sqlite3.IntegrityError):
            conn.execute("INSERT INTO records (id, type, title, status) VALUES ('r1', 'note', 'x', 'wrong')")
        conn.close()

    def test_foreign_keys_enforced(self):
        conn = connect(self.db)
        conn.execute("INSERT INTO records (id, type, title) VALUES ('r1', 'note', 'x')")
        with self.assertRaises(sqlite3.IntegrityError):
            conn.execute("INSERT INTO record_sources (record_id, source_id) VALUES ('r1', 999)")
        conn.close()

    def test_relations_cascade_set_null_restrict(self):
        conn = connect(self.db)
        with conn:
            conn.execute("INSERT INTO documents (id, path, title, status, content_hash) "
                         "VALUES ('d1', 'knowledge/x.md', 'X', 'draft', 'h')")
            conn.execute("INSERT INTO sources (kind, reference) VALUES ('url', 'https://example.org')")
            sid = conn.execute("SELECT id FROM sources").fetchone()[0]
            conn.execute("INSERT INTO records (id, type, title, document_id) VALUES ('r1', 'note', 'x', 'd1')")
            conn.execute("INSERT INTO record_sources (record_id, source_id) VALUES ('r1', ?)", (sid,))
        with self.assertRaises(sqlite3.IntegrityError):  # источник с привязанной записью удалить нельзя
            conn.execute("DELETE FROM sources WHERE id = ?", (sid,))
        with conn:
            conn.execute("DELETE FROM documents WHERE id = 'd1'")
        self.assertIsNone(conn.execute("SELECT document_id FROM records WHERE id='r1'").fetchone()[0])
        with conn:
            conn.execute("DELETE FROM records WHERE id = 'r1'")
        self.assertEqual(conn.execute("SELECT count(*) FROM record_sources").fetchone()[0], 0)
        conn.close()

    def test_updated_at_trigger(self):
        conn = connect(self.db)
        with conn:
            conn.execute("INSERT INTO records (id, type, title) VALUES ('r1', 'note', 'x')")
        before = conn.execute("SELECT created_at, updated_at FROM records").fetchone()
        time.sleep(0.01)
        with conn:
            conn.execute("UPDATE records SET title = 'y' WHERE id = 'r1'")
        after = conn.execute("SELECT created_at, updated_at FROM records").fetchone()
        conn.close()
        self.assertEqual(before["created_at"], after["created_at"])
        self.assertGreater(after["updated_at"], before["updated_at"])

    def test_index_and_check(self):
        stats = kb_index.index_knowledge(self.db)
        self.assertEqual(stats["indexed"], len(knowledge_files()))
        self.assertEqual(stats["skipped"], [])
        errors, warnings = db_check.check_db(self.db)
        self.assertEqual((errors, warnings), ([], []))
        # Повторная индексация ничего не ломает.
        kb_index.index_knowledge(self.db)
        self.assertEqual(db_check.check_db(self.db), ([], []))

    def test_check_detects_stale_index_and_changed_migration(self):
        kb_index.index_knowledge(self.db)
        conn = connect(self.db)
        with conn:
            conn.execute("UPDATE documents SET content_hash = 'old' WHERE id = 'project-overview'")
            conn.execute("UPDATE schema_migrations SET checksum = 'tampered' WHERE version = 1")
        conn.close()
        errors, warnings = db_check.check_db(self.db)
        self.assertTrue(any("изменена после применения" in e for e in errors))
        self.assertTrue(any("индекс устарел" in w for w in warnings))

    def test_integrity_check_passes(self):
        conn = connect(self.db)
        self.assertEqual(conn.execute("PRAGMA integrity_check").fetchone()[0], "ok")
        conn.close()


class KnowledgeTests(unittest.TestCase):
    def test_frontmatter_parser(self):
        meta = parse_frontmatter('---\nid: a-b\ntitle: "T: x"\nsources:\n  - url:https://x.org\n  - file:y\n---\nтекст')
        self.assertEqual(meta, {"id": "a-b", "title": "T: x", "sources": ["url:https://x.org", "file:y"]})
        self.assertIsNone(parse_frontmatter("# без frontmatter"))

    def test_project_validation_passes(self):
        out = io.StringIO()
        with redirect_stdout(out):
            code = validate.main()
        self.assertEqual(code, 0, out.getvalue())

    def test_secret_scanner_detects_token(self):
        fake = "gh" + "p_" + "A" * 36  # собирается в рантайме, чтобы не попасть в файл
        self.assertTrue(validate.SECRET_PATTERNS["GitHub-токен"].search(fake))

    def test_secret_scanner_detects_google_api_key(self):
        fake = "AI" + "za" + "Sy" + "B" * 33  # собирается в рантайме, чтобы не попасть в файл
        self.assertTrue(any(p.search(fake) for p in validate.SECRET_PATTERNS.values()))

    def test_secret_scanner_detects_filled_gemini_key_any_format(self):
        filled = "GEMINI" + "_API_KEY=" + "x7" * 20
        self.assertTrue(any(p.search(filled) for p in validate.SECRET_PATTERNS.values()))
        empty = "GEMINI" + "_API_KEY=\nGEMINI_MODEL="
        self.assertFalse(any(p.search(empty) for p in validate.SECRET_PATTERNS.values()))
        code = "const apiKey = process.env." + "GEMINI" + "_API_KEY?.trim();"
        self.assertFalse(any(p.search(code) for p in validate.SECRET_PATTERNS.values()))

    def test_secret_scanner_checks_web_sources(self):
        for suffix in (".ts", ".tsx", ".mjs", ".js"):
            self.assertIn(suffix, validate.TEXT_SUFFIXES)
        self.assertIn(".example", validate.TEXT_SUFFIXES)  # web/.env.example


@unittest.skipUnless(shutil.which("git") and (ROOT / ".git").exists(), "git-репозиторий не найден")
class GitIgnoreTests(unittest.TestCase):
    def check_ignored(self, path: str) -> bool:
        return subprocess.run(["git", "check-ignore", "-q", path], cwd=ROOT).returncode == 0

    def test_local_artifacts_ignored(self):
        for path in ["data/k-life.db", "data/k-life.db-wal", ".env", ".env.local",
                     "scripts/__pycache__/x.pyc", "~$K-Life_AI_Presentation.pptx"]:
            self.assertTrue(self.check_ignored(path), f"{path} должен игнорироваться")

    def test_project_files_not_ignored(self):
        for path in ["AGENTS.md", "knowledge/README.md", "db/migrations/001_init.sql",
                     "data/.gitkeep", ".env.example", "presentation/K-Life_AI_Presentation.pptx"]:
            self.assertFalse(self.check_ignored(path), f"{path} не должен игнорироваться")


if __name__ == "__main__":
    unittest.main()
