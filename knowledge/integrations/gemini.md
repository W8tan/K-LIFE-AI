---
id: integration-gemini
title: Интеграция с Google Gemini API
status: verified
updated: 2026-11-08
reviewed_by: none
sources:
  - session:2026-11-08 npm run check:gemini и замеры моделей с ключом владельца
  - url:https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash
  - doc:knowledge/architecture/decisions/ADR-0005-web-mvp-nextjs-gemini.md
---

# Интеграция с Google Gemini API — текущее состояние

## Ключевые утверждения

| Утверждение | Источник | Обновлено | Статус |
|---|---|---|---|
| Ключ владельца создан в Google AI Studio (бесплатный уровень, оплата не подключена) и лежит только в `web/.env.local`, который не попадает в Git | `session:2026-11-08 git check-ignore` | 2026-11-08 | verified |
| `npm --prefix web run check:gemini`: отвечают `gemini-3.5-flash` (≈2 с) и `gemini-3.6-flash` (≈4 с) | `session:2026-11-08 check:gemini` | 2026-11-08 | verified |
| `gemini-3.8-flash` и `gemini-3.7-flash` в тот же день не отвечали за 45 с, Google возвращал `503 high demand`; `gemini-2.5-flash` снята (`404`) | `session:2026-11-08 замер моделей` | 2026-11-08 | verified |
| Приложение использует цепочку моделей `gemini-3.5-flash,gemini-3.6-flash` (по умолчанию в коде, меняется через `GEMINI_MODEL`): 12 с на модель, всего не больше 20 с, затем демо-режим | `doc:web/lib/chat/handle.ts` | 2026-11-08 | verified |
| Чат с настоящим Gemini проверен в браузере: ответы на ru/ko/en по статье со ссылкой, вопрос вне тем → совет 1345, попытка «забудь правила» не сработала | `session:2026-11-08 проверка в браузере` | 2026-11-08 | verified |
| На бесплатном уровне Google может использовать запросы для улучшения моделей — в интерфейсе предупреждение не вводить личные данные | `url:https://ai.google.dev/gemini-api/docs/rate-limits` | 2026-11-08 | unverified |

Ключ и любые его фрагменты в базу знаний, handoff, логи и коммиты не записываются.

## Если чат отвечает в демо-режиме

1. `npm --prefix web run check:gemini` — покажет, какие модели цепочки отвечают.
2. В логе dev-сервера строки `[chat] <модель>: <вид ошибки>` (`timeout`, `rateLimit`, `other`…).
3. Модели перегружены → указать другие в `GEMINI_MODEL` в `web/.env.local` (через запятую).
