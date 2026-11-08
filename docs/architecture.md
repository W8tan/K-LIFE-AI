# Архитектура локальной инфраструктуры

Документ описывает **текущую** инфраструктуру (этап 0). Архитектура будущего приложения
(RAG, LLM, мобильный клиент) описана как концепция в `knowledge/project/overview.md`
и ещё не реализована.

## Компоненты и связи

```
                 ┌────────────── люди и AI-агенты ──────────────┐
                 │  Claude Code · Codex · ChatGPT · другие       │
                 └──────┬───────────────┬────────────────┬───────┘
                        │ читают        │ пишут          │ ветки / PR
                        ▼               ▼                ▼
  AGENTS.md ──► knowledge/agents/rules.md      handoff/*.md        Git (локально)
  CLAUDE.md ──► AGENTS.md                       (рабочие заметки)   └─► GitHub (не подключён)
                        │
                        ▼
                 knowledge/*.md  ── единственный источник истины (Markdown + frontmatter)
                        │
                        │ scripts/kb_index.py (односторонняя индексация)
                        ▼
                 data/k-life.db (SQLite)  ◄── db/migrations/NNN_*.sql (scripts/db_init.py)
                        │
                        └── scripts/db_check.py (целостность, миграции, свежесть индекса)

  scripts/validate.py — проверяет knowledge/, agents/registry.json, цепочку инструкций, ссылки, секреты
```

## Принципы

1. **Single Source of Truth.** Знания хранятся только в `knowledge/` ([ADR-0001](../knowledge/architecture/decisions/ADR-0001-knowledge-single-source.md)).
2. **Производный индекс.** БД пересобирается из Markdown, данные не синхронизируются вручную
   ([ADR-0002](../knowledge/architecture/decisions/ADR-0002-sqlite-local-index.md)).
3. **Изменения через ветки и PR** ([ADR-0003](../knowledge/architecture/decisions/ADR-0003-git-branches-and-pr.md)).
4. **Минимум зависимостей.** Только стандартная библиотека Python, без фреймворков.
5. **Разделение «подготовлено» и «подключено».** Статус каждой интеграции фиксируется
   в `knowledge/integrations/` только по факту проверки.

## База данных

| Таблица | Назначение |
|---|---|
| `schema_migrations` | Применённые миграции: версия, имя, контрольная сумма, время |
| `documents` | Индекс документов `knowledge/` (id, путь, статус, хеш содержимого) |
| `sources` | Источники: `file`, `url`, `doc`, `person`, `session`, `other` |
| `document_sources` | Связь документов с источниками |
| `records` | Структурированные записи с идентификатором, типом, статусом и необязательной ссылкой на документ |
| `record_sources` | Связь записей с источниками |

Во всех таблицах есть `created_at` и `updated_at` (UTC, ISO 8601). `updated_at` обновляется триггером.

**Расширение:** новая таблица или поле добавляется новым файлом `db/migrations/002_*.sql`.
**Переход на PostgreSQL/Supabase:** схема переносима (TEXT-ключи, CHECK, внешние ключи).
Переписать нужно `DEFAULT (strftime(...))` → `DEFAULT now()` и триггеры. `documents` и `sources`
пересобираются индексатором, а `records` и `record_sources` выгружаются отдельно.

## Чего здесь сознательно нет

- Полноценного RAG-конвейера (векторный поиск, NLP-разбор): веб-MVP передаёт модели все статьи
  языка целиком — их 8 ([спецификация](superpowers/specs/2026-11-08-k-life-web-mvp-design.md)).
  Оркестратор **разработки** есть: [orchestrator.md](orchestrator.md), ADR-0004.
- Публичного хостинга: инструкция готова ([deploy-vercel.md](deploy-vercel.md)), решение за владельцем.
  Удалённый репозиторий: [knowledge/integrations/github.md](../knowledge/integrations/github.md).
