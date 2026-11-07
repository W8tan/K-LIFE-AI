---
id: short-task-id
title: Кратко, что нужно сделать
status: draft
agent: claude-code
type: docs
depends_on:
files:
  - docs/example.md
checks:
  - default
profile: default
max_attempts: 2
---

<!--
Шаблон задачи оркестратора. Скопируйте в tasks/<id>.md и заполните.

Поля:
  id           — a-z0-9-, совпадает с именем файла; входит в имя ветки <type>/<agent>-<id>
  status       — draft (не запускать) | ready (можно запускать) | cancelled
  agent        — id из agents/registry.json со статусом verified
  type         — feat | fix | docs | kb | chore | refactor | test
  depends_on   — id задач, ветки которых должны быть уже влиты в main (список "  - id")
  files        — какие файлы агенту разрешено менять (шаблоны fnmatch, * совпадает и с "/")
  checks       — наборы проверок из agents/orchestrator.json: default (validate + Python-тесты),
                 web (npm ci, затем lint, test, build в web/); можно несколько
  profile      — разрешения агента: default (без интернета) или content (чтение только
                 официальных сайтов Кореи — для статей справочника)
  max_attempts — сколько раз агент может исправлять работу после проваленных проверок

Подробнее: docs/orchestrator.md
-->

## Цель

Что должно появиться или измениться в итоге.

## Контекст

Какие файлы прочитать, на какие решения опереться.

## Критерий готовности

- Проверяемые условия, например: «в docs/example.md есть раздел X со ссылкой на Y».
