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
| Репозиторий https://github.com/Wo1DoS/K-Life-AI — приватный, у `Wo1DoS` права ADMIN | `session:2026-11-05 gh repo view` | 2026-11-05 | verified |
| Локальный репозиторий подключён: `origin` = `https://github.com/Wo1DoS/K-Life-AI.git`, `main` отслеживает `origin/main` | `session:2026-11-05 git remote -v` | 2026-11-05 | verified |
| Первый push `main` выполнен с согласия владельца (коммит `eb4c7f3`, 38 файлов; БД, `.env` и кэш не отправлены) | `session:2026-11-05 git push, gh api` | 2026-11-05 | verified |
| Защита ветки `main` на GitHub **не настроена** | `session:2026-11-05` | 2026-11-05 | verified |
| Git на этой машине по умолчанию берёт пароль из Windows Credential Manager. Чтобы push шёл именно от `Wo1DoS`, первый push выполнен с `-c credential.helper="!gh auth git-credential"` | `session:2026-11-05 git config --get-all credential.helper` | 2026-11-05 | verified |

Токены и пароли здесь не хранятся. Авторизация находится в системном хранилище учётных данных (`gh auth`, keyring).

## Что доступно сейчас

- Локально: ветки, коммиты, diff, история; `git fetch` из `origin`.
- Через `gh` от имени `Wo1DoS`: чтение репозитория, PR, issues.
- Запись (push веток, создание PR, merge, настройки) — только с согласия владельца
  (см. [docs/github-workflow.md](../../docs/github-workflow.md)).

## Следующие шаги

1. По желанию владельца: `gh auth setup-git`, чтобы git всегда авторизовался через `gh`
   (меняет глобальный конфиг git — только с согласия владельца).
2. По желанию владельца: защитить `main` на GitHub (запрет прямого push, обязательный PR).

## Правила работы

См. [docs/github-workflow.md](../../docs/github-workflow.md) и
[ADR-0003](../architecture/decisions/ADR-0003-git-branches-and-pr.md).
