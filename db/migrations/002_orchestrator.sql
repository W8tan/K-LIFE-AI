-- 002_orchestrator: история запусков оркестратора разработки (ADR-0004).
-- Одна строка — один запуск задачи агентом (с несколькими попытками внутри).

CREATE TABLE orchestrator_runs (
    id            TEXT PRIMARY KEY CHECK (length(id) > 0),
    task_id       TEXT NOT NULL CHECK (length(task_id) > 0),
    agent_id      TEXT NOT NULL CHECK (length(agent_id) > 0),
    branch        TEXT NOT NULL,
    worktree      TEXT NOT NULL,
    status        TEXT NOT NULL DEFAULT 'running'
                  CHECK (status IN ('running', 'succeeded', 'failed', 'cancelled')),
    attempts      INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    commit_sha    TEXT,                      -- коммит с результатом (только для succeeded)
    changed_files TEXT,                      -- JSON-массив путей, изменённых агентом
    summary       TEXT,                      -- итог от агента или причина провала
    log_path      TEXT,
    started_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    finished_at   TEXT,
    updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX idx_orchestrator_runs_task ON orchestrator_runs (task_id);

CREATE TRIGGER trg_orchestrator_runs_updated AFTER UPDATE ON orchestrator_runs
FOR EACH ROW WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE orchestrator_runs SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = NEW.id;
END;
