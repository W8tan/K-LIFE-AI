---
id: integration-github
title: Интеграция с GitHub
status: verified
updated: 2026-11-05
reviewed_by: none
sources:
  - session:2026-11-05 проверка git, gh auth status, gh api user
  - person:владелец проекта (переход на новый аккаунт W8tan, 2026-11-05)
---

# Интеграция с GitHub — текущее состояние

## Ключевые утверждения

| Утверждение | Источник | Обновлено | Статус |
|---|---|---|---|
| Рабочий GitHub-аккаунт проекта — `W8tan` (новый аккаунт владельца, заменил `Wo1DoS`) | `person:владелец`, `session:2026-11-05` | 2026-11-05 | verified |
| GitHub CLI авторизован, активный аккаунт — `W8tan` (`gh api user` → `W8tan`; токен в системном keyring) | `session:2026-11-05 gh auth status` | 2026-11-05 | verified |
| Основной репозиторий — https://github.com/W8tan/K-LIFE-AI: приватный, у `W8tan` права ADMIN, ветка по умолчанию `main` | `session:2026-11-05 gh repo view` | 2026-11-05 | verified |
| `origin` = `https://github.com/W8tan/K-LIFE-AI.git`; отправлены `main`, `feat/claude-code-orchestrator`, `kb/claude-code-github-connected` | `session:2026-11-05 git push, git ls-remote` | 2026-11-05 | verified |
| Прежний репозиторий https://github.com/Wo1DoS/K-Life-AI сохранён как remote `wo1dos` и больше не основной; у `W8tan` в нём права WRITE | `session:2026-11-05 git remote -v, gh repo view` | 2026-11-05 | verified |
| Git в этом репозитории авторизуется через `gh` (локальный `credential.https://github.com.helper = !gh auth git-credential`, глобальный конфиг не менялся), поэтому push идёт от `W8tan`, а не от учётных данных `Wo1DoS` в Windows Credential Manager | `session:2026-11-05 git config --local` | 2026-11-05 | verified |
| Автор коммитов в этом репозитории — `Bogdan <paprika4939@gmail.com>` (локальный `git config`, выбран владельцем). Ранние коммиты подписаны `Wo1DoS` (noreply) | `session:2026-11-05 git config --local` | 2026-11-05 | verified |
| Защита ветки `main` на GitHub **не настроена**; CI (GitHub Actions) нет | `session:2026-11-05` | 2026-11-05 | verified |

Токены и пароли здесь не хранятся. Авторизация находится в системном хранилище учётных данных (`gh auth`, keyring).

## Что доступно сейчас

- Локально: ветки, коммиты, diff, история; `git fetch` из `origin`.
- Через `gh` от имени `W8tan`: чтение репозитория, PR, issues.
- Запись (push веток, создание PR, merge, настройки) — только с согласия владельца
  (см. [docs/github-workflow.md](../../docs/github-workflow.md)).

## Следующие шаги

1. Решить судьбу `Wo1DoS/K-Life-AI` (архивировать или удалить) — делает владелец на GitHub.
2. По желанию владельца: защитить `main` в `W8tan/K-LIFE-AI` (запрет прямого push, обязательный PR).

## Правила работы

См. [docs/github-workflow.md](../../docs/github-workflow.md) и
[ADR-0003](../architecture/decisions/ADR-0003-git-branches-and-pr.md).
