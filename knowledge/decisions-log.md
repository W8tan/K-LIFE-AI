---
id: decisions-log
title: История принятых решений
status: verified
updated: 2026-11-05
reviewed_by: none
sources:
  - session:2026-10-27 создание презентаций
  - session:2026-11-05 задача на локальную инфраструктуру
---

# История принятых решений

Новые записи добавляются в конец таблицы. Крупные архитектурные решения дополнительно
оформляются как ADR в `architecture/decisions/`.

| Дата | Решение | Кто принял | Ссылка |
|---|---|---|---|
| 2026-10-27 | Подготовлены презентации концепции K-Life AI (10 и 5 слайдов, корейский) | владелец + claude-code | `file:presentation/K-Life_AI_Presentation.pptx` |
| 2026-11-05 | Инфраструктура размещается в папке `K-Life AI`, проект называется K-Life-AI | владелец | `session:2026-11-05` |
| 2026-11-05 | Markdown в `knowledge/` — единственный источник знаний | claude-code, ожидает ревью владельца | [ADR-0001](architecture/decisions/ADR-0001-knowledge-single-source.md) |
| 2026-11-05 | SQLite — локальный индекс и хранилище записей | claude-code, ожидает ревью владельца | [ADR-0002](architecture/decisions/ADR-0002-sqlite-local-index.md) |
| 2026-11-05 | Все изменения через ветки и Pull Requests | claude-code, ожидает ревью владельца | [ADR-0003](architecture/decisions/ADR-0003-git-branches-and-pr.md) |
| 2026-11-05 | Рабочий GitHub-аккаунт и автор коммитов — `Wo1DoS` | владелец | [integrations/github.md](integrations/github.md) |
| 2026-11-05 | Локальный репозиторий подключён к `Wo1DoS/K-Life-AI`, выполнен первый push `main` | владелец | [integrations/github.md](integrations/github.md) |
| 2026-11-05 | Создать оркестратор разработки: задачи из `tasks/` выполняются агентами автоматически, push и merge — только владелец | владелец | [ADR-0004](architecture/decisions/ADR-0004-dev-orchestrator.md) |
| 2026-11-05 | Рабочий GitHub-аккаунт — `W8tan`; основной репозиторий — `W8tan/K-LIFE-AI`, прежний `Wo1DoS/K-Life-AI` оставлен как remote `wo1dos` | владелец | [integrations/github.md](integrations/github.md) |
| 2026-11-08 | Начать разработку: веб-MVP «работа и быт», ru/ko/en, справочник + чат, Next.js, Google Gemini (бесплатно), демо на localhost ≈ 2026-11-22 | владелец | [ADR-0005](architecture/decisions/ADR-0005-web-mvp-nextjs-gemini.md) |
| 2026-11-08 | Статьи справочника пишет оркестратор (профиль `content`: только официальные сайты), Claude сверяет числа, владелец ставит `verified` | владелец + claude-code | [content-verification](../docs/content-verification.md) |
| 2026-11-08 | Цепочка из 5 моделей Gemini и кэш одинаковых ответов — из-за перегрузки моделей (503) и дневной бесплатной квоты на модель (429) | claude-code, ожидает ревью владельца | [integrations/gemini.md](integrations/gemini.md) |
