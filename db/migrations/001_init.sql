-- 001_init: базовая схема локального хранилища K-Life AI.
-- Правила: применённую миграцию не редактировать; изменения — только новым файлом NNN_name.sql.
-- Переносимость: TEXT-идентификаторы, время ISO 8601 UTC, CHECK и внешние ключи.
-- Специфично для SQLite: DEFAULT (strftime(...)) и триггеры updated_at (при миграции на PostgreSQL заменить).

-- Индекс Markdown-документов из knowledge/. Пересобирается scripts/kb_index.py, вручную не редактируется.
CREATE TABLE documents (
    id           TEXT PRIMARY KEY CHECK (length(id) > 0),
    path         TEXT NOT NULL UNIQUE,
    title        TEXT NOT NULL,
    status       TEXT NOT NULL CHECK (status IN ('verified', 'draft', 'unverified', 'deprecated')),
    doc_updated  TEXT,                       -- поле updated из frontmatter (ГГГГ-ММ-ДД)
    content_hash TEXT NOT NULL,              -- sha256 содержимого файла
    created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Источники утверждений: файлы, URL, документы, люди, рабочие сессии.
CREATE TABLE sources (
    id         INTEGER PRIMARY KEY,
    kind       TEXT NOT NULL CHECK (kind IN ('file', 'url', 'doc', 'person', 'session', 'other')),
    reference  TEXT NOT NULL CHECK (length(reference) > 0),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (kind, reference)
);

-- Структурированные записи (задачи, наблюдения, результаты работы агентов и т. п.).
CREATE TABLE records (
    id          TEXT PRIMARY KEY CHECK (length(id) > 0),
    type        TEXT NOT NULL CHECK (length(type) > 0),
    title       TEXT NOT NULL CHECK (length(title) > 0),
    body        TEXT,
    status      TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('verified', 'draft', 'unverified', 'deprecated')),
    document_id TEXT REFERENCES documents (id) ON DELETE SET NULL,
    created_by  TEXT,                        -- id агента или человека
    created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE document_sources (
    document_id TEXT    NOT NULL REFERENCES documents (id) ON DELETE CASCADE,
    source_id   INTEGER NOT NULL REFERENCES sources (id) ON DELETE CASCADE,
    PRIMARY KEY (document_id, source_id)
);

CREATE TABLE record_sources (
    record_id TEXT    NOT NULL REFERENCES records (id) ON DELETE CASCADE,
    source_id INTEGER NOT NULL REFERENCES sources (id) ON DELETE RESTRICT,
    note      TEXT,
    PRIMARY KEY (record_id, source_id)
);

CREATE INDEX idx_records_type ON records (type);
CREATE INDEX idx_records_document ON records (document_id);
CREATE INDEX idx_document_sources_source ON document_sources (source_id);
CREATE INDEX idx_record_sources_source ON record_sources (source_id);

CREATE TRIGGER trg_documents_updated AFTER UPDATE ON documents
FOR EACH ROW WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE documents SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = NEW.id;
END;

CREATE TRIGGER trg_sources_updated AFTER UPDATE ON sources
FOR EACH ROW WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE sources SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = NEW.id;
END;

CREATE TRIGGER trg_records_updated AFTER UPDATE ON records
FOR EACH ROW WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE records SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = NEW.id;
END;
