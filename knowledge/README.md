---
id: knowledge-index
title: Индекс базы знаний
status: verified
updated: 2026-11-05
reviewed_by: claude-code
sources:
  - doc:docs/knowledge-base.md
---

# База знаний K-Life AI

Единый источник истины (Single Source of Truth) для всех людей и AI-агентов проекта.
Общие знания хранятся **только здесь**. Инструкции агентов (`AGENTS.md`, `CLAUDE.md`, `agents/`)
ссылаются на эти файлы и не дублируют их содержимое.

Устройство базы и правила редактирования: [docs/knowledge-base.md](../docs/knowledge-base.md).

## Разделы

| Файл | Содержание |
|---|---|
| [project/overview.md](project/overview.md) | Что такое K-Life AI, текущий статус |
| [project/goals-and-requirements.md](project/goals-and-requirements.md) | Цели и требования |
| [architecture/decisions/](architecture/decisions/) | Архитектурные решения (ADR) |
| [standards/technical-standards.md](standards/technical-standards.md) | Технические стандарты |
| [agents/rules.md](agents/rules.md) | Правила работы AI-агентов (канонический текст) |
| [decisions-log.md](decisions-log.md) | Хронология принятых решений |
| [integrations/github.md](integrations/github.md) | Состояние интеграции с GitHub |
| [integrations/ai-agents.md](integrations/ai-agents.md) | Состояние подключения AI-агентов |
| [integrations/gemini.md](integrations/gemini.md) | Состояние подключения Google Gemini API |
| [_templates/entry.md](_templates/entry.md) | Шаблон нового документа |

## Обязательный формат

Каждый документ начинается с метаданных (frontmatter):

- `id` — уникальный идентификатор (латиница, `a-z0-9-`);
- `title` — заголовок;
- `status` — `verified` | `draft` | `unverified` | `deprecated`;
- `updated` — дата последнего изменения `ГГГГ-ММ-ДД`;
- `reviewed_by` — кто проверил (`none`, если никто);
- `sources` — список источников с префиксом вида: `file:`, `url:`, `doc:`, `person:`, `session:`.

Важные утверждения внутри документа оформляются таблицей
`Утверждение | Источник | Обновлено | Статус`, чтобы у каждого факта был источник и статус проверки.

Формат проверяется скриптом `scripts/validate.py`.
