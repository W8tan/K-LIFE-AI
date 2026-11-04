# Устройство общей базы знаний

## Где что лежит

`knowledge/` — единственное место для общих знаний. Индекс разделов: [knowledge/README.md](../knowledge/README.md).

| Раздел | Что хранить |
|---|---|
| `project/` | Описание проекта, цели, требования |
| `architecture/decisions/` | ADR: одно решение — один файл `ADR-NNNN-тема.md` |
| `standards/` | Технические стандарты и соглашения |
| `agents/rules.md` | Правила работы агентов (канонический текст) |
| `decisions-log.md` | Хронология всех решений (одна строка на решение) |
| `integrations/` | Фактическое состояние внешних интеграций |

## Формат документа

Шаблон: [knowledge/_templates/entry.md](../knowledge/_templates/entry.md).

```markdown
---
id: project-overview          # уникальный, a-z0-9-
title: Описание проекта
status: draft                 # verified | draft | unverified | deprecated
updated: 2026-11-05           # дата последнего изменения
reviewed_by: none             # кто проверил
sources:
  - file:presentation/K-Life_AI_Presentation.pptx
  - url:https://www.hikorea.go.kr
---
```

Ключевые утверждения внутри документа оформляются таблицей:

| Утверждение | Источник | Обновлено | Статус |
|---|---|---|---|
| … | `url:…` | 2026-11-05 | verified |

### Значения статуса

- `verified` — подтверждено первоисточником или реальной проверкой (команда, тест, официальный сайт).
- `draft` — сформулировано, но не подтверждено владельцем проекта.
- `unverified` — предположение или сведения от другого агента, которые ещё не проверены.
- `deprecated` — устарело. Документ не удаляется сразу, чтобы сохранить историю.

## Правила изменения

1. Перед добавлением факта найти существующий документ по теме (`knowledge/README.md`)
   и дополнить его, а не создавать дубль.
2. При изменении обновить `updated`, а при смене статуса — `reviewed_by`.
3. Без источника факт получает статус `unverified`.
4. Выдуманные данные, секреты и персональные данные запрещены.
5. Изменения проходят через ветку и Pull Request.
6. После изменений: `uv run python scripts/validate.py` и `uv run python scripts/kb_index.py`.

## Как агенты используют базу

- **Чтение:** агент открывает `knowledge/README.md` и переходит к нужным документам.
  Для структурированных запросов есть индекс в SQLite, например:
  ```sql
  SELECT d.path, d.status FROM documents d
  JOIN document_sources ds ON ds.document_id = d.id
  JOIN sources s ON s.id = ds.source_id WHERE s.kind = 'url';
  ```
- **Запись:** только в Markdown. Индекс обновляется скриптом и вручную не редактируется.
- **Проверка свежести:** `scripts/db_check.py` предупреждает, если индекс устарел.
