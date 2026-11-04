# K-Life AI

**K-Life AI** (외국인을 위한 AI 생활 도우미) — концепция многоязычного AI-помощника
для иностранцев в Южной Корее. Университетский проект по предмету «Искусственный интеллект».

Сейчас в репозитории — **локальная инфраструктура** для будущей разработки несколькими AI-агентами:
общая база знаний, правила работы агентов, локальная SQLite-БД и Git-процесс.
Само приложение пока не разрабатывается.

## Быстрый старт

Требования: Git, [uv](https://docs.astral.sh/uv/) (запускает Python 3.12+). Внешних Python-пакетов нет.

```bash
uv run python scripts/db_init.py      # создать/обновить data/k-life.db
uv run python scripts/kb_index.py     # проиндексировать knowledge/ в БД
uv run python scripts/db_check.py     # проверить целостность БД и актуальность индекса
uv run python scripts/validate.py     # проверить базу знаний, инструкции, ссылки, секреты
uv run python -m unittest discover -s tests   # автотесты
```

На этой машине команда `python` — заглушка Microsoft Store, поэтому Python запускается через `uv run python`.

## Структура

| Путь | Назначение |
|---|---|
| `AGENTS.md` | Точка входа для любого AI-агента |
| `CLAUDE.md` | Дополнение для Claude (импортирует `AGENTS.md`) |
| `knowledge/` | Общая база знаний — единственный источник истины |
| `agents/` | Реестр AI-агентов и их статус подключения |
| `handoff/` | Передача контекста между агентами |
| `tasks/` | Очередь задач для [оркестратора разработки](docs/orchestrator.md) |
| `db/migrations/` | Версионируемая SQL-схема |
| `scripts/` | Инициализация и проверка БД, индексация, валидация |
| `tests/` | Автотесты инфраструктуры |
| `docs/` | Документация: [архитектура](docs/architecture.md), [база знаний](docs/knowledge-base.md), [GitHub](docs/github-workflow.md), [агенты](docs/agent-workflow.md), [оркестратор](docs/orchestrator.md) |
| `data/` | Локальная БД (в Git не попадает) |
| `presentation/` | Презентации концепции (10 и 5 слайдов, `.pptx` и `.pdf`) |

## Статус интеграций

- **AI-агенты:** проверен только Claude Code. Остальные запланированы
  ([подробно](knowledge/integrations/ai-agents.md)).
- **GitHub:** аккаунт `Wo1DoS`, репозиторий `Wo1DoS/K-Life-AI` (приватный, пока пустой) ещё не подключён как remote
  ([подробно](knowledge/integrations/github.md)).
