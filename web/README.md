# K-Life AI — веб-приложение

Многоязычный помощник для иностранцев в Корее по теме «работа и быт»: справочник из 8 тем
на русском, корейском и английском и чат на Google Gemini, который отвечает только по
справочнику и ссылается на статьи.

- Спецификация: [../docs/superpowers/specs/2026-11-08-k-life-web-mvp-design.md](../docs/superpowers/specs/2026-11-08-k-life-web-mvp-design.md)
- Сценарий показа: [../docs/demo.md](../docs/demo.md)
- Подключение Gemini: [../knowledge/integrations/gemini.md](../knowledge/integrations/gemini.md)
- Публичная ссылка (Vercel): [../docs/deploy-vercel.md](../docs/deploy-vercel.md)

## Запуск

Команды из корня репозитория (нужен Node.js 22):

```bash
npm --prefix web ci
npm --prefix web run dev
```

Откройте http://localhost:3000 — сайт перейдёт на язык браузера (`/ru`, `/ko` или `/en`).

Для показа запускайте собранную версию — она быстрее и стабильнее:

```bash
npm --prefix web run build
npm --prefix web start
```

## Ключ Gemini

1. Создайте ключ в Google AI Studio (https://aistudio.google.com, раздел API keys) — без
   подключения оплаты действует бесплатный уровень.
2. Скопируйте `web/.env.example` в `web/.env.local` и впишите ключ после `GEMINI_API_KEY=`.
   Файл `.env.local` не попадает в Git. Ключ никому не пересылайте.
3. Проверьте: `npm --prefix web run check:gemini`.

Без ключа чат работает в **демо-режиме**: подбирает статью по ключевым словам.
Принудительно включить демо-режим: `DEMO_MODE=fallback` в `web/.env.local`.

## Проверки

```bash
npm --prefix web run lint
npm --prefix web test
npm --prefix web run build
```

## Устройство

| Папка | Что там |
|---|---|
| `app/[locale]/` | Страницы: главная (чат + темы) и статья |
| `app/api/chat/route.ts` | `POST /api/chat` — единственное место, где используется ключ |
| `lib/chat/` | Проверка запроса, промпт, ссылки на статьи, демо-режим, лимит, вызов Gemini |
| `lib/content/` | Загрузка, проверка и безопасный вывод статей |
| `content/topics/<тема>/{ko,ru,en}.md` | Статьи справочника (пишет оркестратор, проверяет человек) |
| `messages/{ru,ko,en}.json` | Тексты интерфейса |
| `tests/` | Тесты Vitest (Gemini в тестах не вызывается) |
