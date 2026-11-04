---
id: integration-github
title: Интеграция с GitHub
status: verified
updated: 2026-11-05
reviewed_by: none
sources:
  - session:2026-11-05 проверка git, gh auth status, gh api user
  - person:владелец проекта (выбор аккаунта Wo1DoS, 2026-11-05)
---

# Интеграция с GitHub — текущее состояние

## Ключевые утверждения

| Утверждение | Источник | Обновлено | Статус |
|---|---|---|---|
| Рабочий GitHub-аккаунт проекта — `Wo1DoS` (выбран владельцем) | `person:владелец`, `session:2026-11-05` | 2026-11-05 | verified |
| GitHub CLI авторизован, активный аккаунт — `Wo1DoS` (`gh api user` → `Wo1DoS`) | `session:2026-11-05 gh api user` | 2026-11-05 | verified |
| Автор коммитов в этом репозитории — `Wo1DoS` с приватным email GitHub `…+Wo1DoS@users.noreply.github.com` (локальный `git config`, глобальный не менялся) | `session:2026-11-05 git config --local` | 2026-11-05 | verified |
| Локальный Git-репозиторий инициализирован, ветка `main`; первый коммит с инфраструктурой сделан локально (без push) | `session:2026-11-05 git commit` | 2026-11-05 | verified |
| Репозиторий https://github.com/Wo1DoS/K-Life-AI существует: приватный, пустой (без коммитов и веток), создан 2026-11-04T15:06Z; у `Wo1DoS` права ADMIN | `session:2026-11-05 gh repo view` | 2026-11-05 | verified |
| Локальный репозиторий с ним **не связан**: remote не добавлен, push не выполнялся | `session:2026-11-05 git remote -v` | 2026-11-05 | verified |

Токены и пароли здесь не хранятся. Авторизация находится в системном хранилище учётных данных (`gh auth`, keyring).

## Что доступно сейчас

- Локально: ветки, коммиты, diff, история.
- Через `gh` от имени `Wo1DoS`: операции чтения (`gh repo view`, `gh pr list` и т. п.).
- Операции записи на GitHub (создание репозитория, push, PR) **не выполнялись** и требуют
  отдельного согласия владельца.

## Следующие шаги подключения

1. С согласия владельца: `git remote add origin https://github.com/Wo1DoS/K-Life-AI.git`.
2. С согласия владельца: первый push `git push -u origin main`.
3. После push обновить этот документ (дата, ветка по умолчанию) и настроить защиту `main`
   на GitHub (тоже только с согласия владельца).

## Правила работы

См. [docs/github-workflow.md](../../docs/github-workflow.md) и
[ADR-0003](../architecture/decisions/ADR-0003-git-branches-and-pr.md).
