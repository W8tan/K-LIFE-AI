---
id: technical-standards
title: Технические стандарты
status: verified
updated: 2026-11-08
reviewed_by: none
sources:
  - session:2026-11-05 проверка окружения
  - doc:knowledge/architecture/decisions/ADR-0002-sqlite-local-index.md
---

# Технические стандарты

## Окружение (проверено 2026-11-05 на машине владельца)

| Утверждение | Источник | Обновлено | Статус |
|---|---|---|---|
| Git 2.55.0, GitHub CLI 2.97.0, Node.js 22.23.2 | `session:2026-11-05 проверка окружения` | 2026-11-05 | verified |
| uv 0.13.7 установлен (2026-11-08: `pip install uv`, `uv.exe` скопирован в `~/.local/bin`, который есть в PATH); `uv run python` → Python 3.15.2 | `session:2026-11-08 uv --version, uv run python --version` | 2026-11-08 | verified |
| Команда `python` в PATH — Python 3.12.10 (`C:\Program Files\Python312`), а не версия проекта, поэтому Python вызывается только через `uv run python` | `session:2026-11-08 python --version` | 2026-11-08 | verified |
| SQLite 3.53.1 через модуль Python `sqlite3`; отдельной утилиты `sqlite3` нет | `session:2026-11-05 проверка окружения` | 2026-11-05 | verified |
| ОС: Windows 11; оболочки Git Bash и PowerShell 5.1 | `session:2026-11-05 проверка окружения` | 2026-11-05 | verified |

## Правила

1. **Зависимости.** Скрипты инфраструктуры используют только стандартную библиотеку Python.
   Новая зависимость добавляется отдельным ADR.
2. **Запуск скриптов:** `uv run python scripts/<имя>.py` (Python не вызывается напрямую).
3. **Кодировка и переводы строк:** UTF-8, LF (зафиксировано в `.gitattributes`).
4. **Даты и время:** ISO 8601. Время в БД хранится в UTC (`2026-11-05T12:00:00.000Z`).
5. **Идентификаторы:** документы — `a-z0-9-`; записи БД — строковые (UUID или осмысленный slug).
6. **Схема БД** меняется только новой миграцией. Применённую миграцию не редактируют:
   контрольная сумма проверяется `db_check.py`.
7. **Секреты** хранятся вне репозитория (менеджер учётных данных ОС, `gh auth`, переменные окружения).
   Файлы `.env*` исключены из Git.
8. **Проверки перед PR:** `uv run python scripts/validate.py` и `uv run python -m unittest discover -s tests`.
