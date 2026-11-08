# Полировка интерфейса для показа — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** приложение выглядит как продукт из презентации и удобно показывается на большом экране: фирменный стиль, главная с чатом на первом экране, кнопки-примеры, этапы ожидания и проявление ответа, удобная статья.

**Architecture:** меняется только слой представления (`web/app`, `web/components`, `web/messages`, CSS). Новая логика — маленькие чистые модули с тестами: иконки тем, разбор ответа на блоки, проявление текста, параметр `q`, якоря источников. Сервер чата не трогаем.

**Tech Stack:** Next.js 16, React 19, Tailwind 4, next-intl, `lucide-react`, шрифт Noto Sans KR (`@fontsource/noto-sans-kr`), Vitest.

**Spec:** [docs/superpowers/specs/2026-11-08-demo-polish-design.md](../specs/2026-11-08-demo-polish-design.md)

## Global Constraints

- Только светлая тема; цвета: текст `#0F172A`, второстепенный `#475569`/`#64748B`, основной `#2563EB`, акцент `#38BDF8`, подложки `#EFF6FF`/`#DBEAFE`, границы `#E2E8F0`, фон `#F8FAFC`.
- Шрифт Noto Sans KR, начертания 400/500/700, локально (без Google Fonts).
- Основной текст 18 px; заголовок первого экрана 48 px (≥ 1024 px) / 32 px; ширина контента до 1200 px.
- Все тексты — в `web/messages/{ru,ko,en}.json`, ключи совпадают на трёх языках.
- Не меняются: `web/app/api/chat/*`, `web/lib/chat/{handle,gemini,cache,rate-limit,prompt,citations,validate-request,fallback}.ts`, `web/content/topics/*`, `presentation/*`.
- Анимации ≤ 2 с; при `prefers-reduced-motion: reduce` — без анимаций.
- Из ответа модели не выводится HTML: только текст, абзацы и списки.
- Проверки из корня worktree: `npm --prefix web run lint`, `npm --prefix web test`, `npx --prefix web tsc -p web --noEmit`, `npm --prefix web run build`, `uv run python scripts/validate.py`, `uv run python -m unittest discover -s tests`.

## Review Focus

1. **Параметр `?q=` с очень длинным текстом или HTML** → в поле попадает обычный текст, обрезанный до 1000 символов; ничего не исполняется (тест в задаче 5).
2. **Ссылка `[7]` при пяти источниках или `[1]` внутри кода** → не превращается в якорь (тест в задаче 6).
3. **Двойной щелчок по кнопке-примеру во время ответа** → уходит один запрос (кнопки недоступны, пока `busy`; проверка в задаче 5).
4. **Ответ модели с `- ` и `1. ` вперемешку и пустыми строками** → корректные абзацы и списки, без пустых элементов (тест в задаче 4).
5. **Пустой или очень длинный ответ при проявлении** → пустой не ломает интерфейс, длинный укладывается в 2 с (тест в задаче 4).

---

## Структура файлов

```
web/public/logo.png                    логотип из презентации (ppt/media/image-1-1.png)
web/app/icon.png                       иконка вкладки (тот же логотип)
web/app/globals.css                    тема, фон, типографика
web/app/[locale]/layout.tsx            шрифт, шапка, подвал
web/app/[locale]/page.tsx              первый экран + чат + справочник
web/app/[locale]/topics/[slug]/page.tsx  без изменений логики
web/components/{Header,Footer,Hero,TopicGrid,TopicIcon,Chat,AnswerBody,ArticleView}.tsx
web/lib/content/icons.ts               TOPIC_ICONS
web/lib/content/links.ts               + якоря [n] → #source-n
web/lib/chat/reveal.ts                 revealSteps
web/lib/chat/format.ts                 parseAnswerBlocks
web/lib/chat/query.ts                  initialQuestion
web/messages/{ru,ko,en}.json           hero.*, footer.*, chat.examples, chat.stages.*, chat.reset, article.askAi, article.askQuestion
web/tests/...                          тесты к каждому модулю
docs/demo.md                           шаги показа с кнопками-примерами
```

---

### Task 1: Фирменная основа — тема, шрифт, логотип, шапка

**Files:**
- Create: `web/public/logo.png`, `web/app/icon.png`, `web/components/Header.tsx`
- Modify: `web/app/globals.css`, `web/app/[locale]/layout.tsx`, `web/package.json`

**Interfaces:**
- Produces: CSS-переменные `--color-brand`, `--color-accent`, `--color-ink`, `--color-muted`, `--color-tint`, `--color-tint-strong`, `--color-line`, `--color-page` (Tailwind `@theme`: `bg-brand`, `text-ink` и т. д.); компонент `Header()`.

- [ ] **Step 1:** Извлечь `ppt/media/image-1-1.png` из `presentation/K-Life_AI_Presentation.pptx` (чтение zip, презентацию не менять) в `web/public/logo.png`; уменьшенную копию 256×256 — в `web/app/icon.png` (если уменьшить нечем без новых зависимостей — тот же файл).
- [ ] **Step 2:** `npm --prefix web install @fontsource/noto-sans-kr lucide-react`; в `layout.tsx` импорт `@fontsource/noto-sans-kr/400.css`, `500.css`, `700.css`.
- [ ] **Step 3:** `globals.css`: удалить тёмную тему (`prefers-color-scheme: dark`), задать переменные Global Constraints, `body` — Noto Sans KR, 18 px, фон `#F8FAFC` + два `radial-gradient` голубых пятна + сетка точек (`radial-gradient` 1 px, шаг 24 px, прозрачность ~0.35) в правой половине.
- [ ] **Step 4:** `Header`: логотип 36 px + «K-Life AI» (ссылка на `/`), справа `LanguageSwitcher` (активный — `bg-brand text-white`); контейнер `max-w-[1200px]`. Убрать `dark:`-классы в компонентах.
- [ ] **Step 5: Проверка:** lint, test (103), build OK; браузер 1366×768 `/ru`: светлый фон с пятнами, логотип в шапке и во вкладке.
- [ ] **Step 6:** Коммит `feat(web): фирменный стиль из презентации — тема, шрифт, логотип`.

### Task 2: Иконки тем и карточки справочника

**Files:**
- Create: `web/lib/content/icons.ts`, `web/components/TopicIcon.tsx`, `web/tests/icons.test.ts`
- Modify: `web/components/TopicGrid.tsx`

**Interfaces:**
- Produces: `TOPIC_ICONS: Record<TopicSlug, LucideIcon>` (part-time-work `Clock`, labor-rights `Scale`, job-search `Briefcase`, alien-registration `IdCard`, housing-rent `House`, bank-and-phone `Landmark`, health-insurance `HeartPulse`, emergency-help `Siren`); `TopicIcon({ slug, size?: "sm" | "md" | "lg" })` — иконка в голубом кружке (неизвестный slug → `BookOpen`).

- [ ] **Step 1: Падающий тест** `icons.test.ts`: `it("every topic has an icon")` — для каждого `TOPIC_SLUGS` `TOPIC_ICONS[slug]` определён; `it("icons are distinct")` — 8 разных.
- [ ] **Step 2:** Запуск → FAIL.
- [ ] **Step 3:** Реализовать `icons.ts`, `TopicIcon`; `TopicGrid`: карточки `bg-white rounded-2xl border-line`, иконка `md`, название 20 px, описание muted; hover — `-translate-y-0.5 shadow-md`; сетка 3 колонки ≥ 1024 px.
- [ ] **Step 4:** Тесты PASS; build OK.
- [ ] **Step 5:** Коммит `feat(web): иконки тем и карточки справочника`.

### Task 3: Первый экран, подвал, новые тексты

**Files:**
- Create: `web/components/Hero.tsx`, `web/components/Footer.tsx`
- Modify: `web/messages/*.json`, `web/tests/messages.test.ts`, `web/app/[locale]/page.tsx`, `web/app/[locale]/layout.tsx`

**Interfaces:**
- Produces ключи: `hero.title`, `hero.subtitle`, `hero.facts.languages`, `hero.facts.topics`, `hero.facts.sources`, `footer.disclaimer`, `footer.poweredBy`, `chat.examples` (массив из 4 строк — тексты из спецификации, раздел 4), `chat.stages.search`, `chat.stages.read`, `chat.stages.write`, `chat.reset`, `article.askAi`, `article.askQuestion` (с `{title}`).

- [ ] **Step 1: Падающий тест** в `messages.test.ts`: новые ключи в `REQUIRED_KEYS`; `it("has 4 example questions per locale")` — `ru.chat.examples`, `ko…`, `en…` — массивы длины 4 из непустых строк ≤ 1000 символов; `article.askQuestion` содержит `{title}`.
- [ ] **Step 2:** Запуск → FAIL.
- [ ] **Step 3:** Тексты на трёх языках; `Hero` (заголовок 32/48 px, подзаголовок, три значка-факта); `Footer`; `page.tsx` — сетка `lg:grid-cols-[1fr_1.1fr]`: слева `Hero`, справа `Chat`; ниже справочник.
- [ ] **Step 4:** Тесты PASS; браузер 1366×768 и 1920×1080: заголовок и карточка чата видны без прокрутки.
- [ ] **Step 5:** Коммит `feat(web): первый экран и подвал`.

### Task 4: Разбор и проявление ответа

**Files:**
- Create: `web/lib/chat/format.ts`, `web/lib/chat/reveal.ts`, `web/components/AnswerBody.tsx`, тесты `web/tests/chat/format.test.ts`, `reveal.test.ts`

**Interfaces:**
- Produces:
  - `type AnswerBlock = { kind: "p"; text: string } | { kind: "ul" | "ol"; items: string[] }`; `parseAnswerBlocks(text: string): AnswerBlock[]` — пустая строка разделяет блоки; строки `- `/`* ` → `ul`, `1. `/`2) ` → `ol`; `**жирный**` снимается до текста (без HTML).
  - `revealSteps(text: string, maxMs = 2000, stepMs = 40): string[]` — префиксы текста по словам (с сохранением переводов строк), число шагов ≤ `maxMs / stepMs`, последний элемент — весь текст; пустой текст → `[""]`.
  - `AnswerBody({ text })` — рендер блоков.

- [ ] **Step 1: Падающие тесты:** абзацы (`"a\n\nb"` → 2 `p`); список `- x\n- y` → `ul` с 2 элементами; `1. x\n2. y` → `ol`; смешанный текст с пустыми строками → без пустых элементов; `**важно**` → `важно`; `revealSteps("")` → `[""]`; `revealSteps("один два три")` — последний = исходный, каждый — префикс следующего; 2000 слов → длина ≤ 50; переводы строк сохранены в префиксах.
- [ ] **Step 2:** Запуск → FAIL.
- [ ] **Step 3:** Реализовать модули и `AnswerBody` (абзацы `p`, списки `ul/ol` с отступами).
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** Коммит `feat(web): разбор ответа на абзацы и списки, проявление текста`.

### Task 5: Чат для показа

**Files:**
- Create: `web/lib/chat/query.ts`, `web/tests/chat/query.test.ts`
- Modify: `web/components/Chat.tsx`

**Interfaces:**
- Consumes: `chat.examples`, `chat.stages.*`, `chat.reset` (задача 3); `revealSteps`, `AnswerBody` (задача 4); `TopicIcon` (задача 2).
- Produces: `initialQuestion(q: string | string[] | null | undefined): string` — первая строка, `trim`, обрезка до `MAX_MESSAGE_LENGTH` (1000), иначе `""`.

- [ ] **Step 1: Падающий тест** `query.test.ts`: `null`/`""`/`"   "` → `""`; `"Как ARC?"` → то же; массив → первый элемент; 1500 символов → 1000; `"<img src=x onerror=alert(1)>"` → возвращается как строка (вставляется в `value` поля, не как HTML).
- [ ] **Step 2:** FAIL → реализовать → PASS.
- [ ] **Step 3:** `Chat.tsx`:
  - поле получает начальное значение `initialQuestion(useSearchParams().get("q"))` (без автоотправки);
  - кнопки-примеры (`t.raw("chat.examples")`) под полем, пока лента пуста; нажатие → `send(text)`; все кнопки и поле недоступны, пока `busy`;
  - во время `busy` — этапы `search` → `read` → `write`, смена каждые 1500 мс (последний держится);
  - ответ проявляется шагами `revealSteps` каждые 40 мс; при `prefers-reduced-motion: reduce` — сразу целиком;
  - вопрос — `bg-brand text-white` справа; ответ — белая карточка слева с логотипом 24 px и `AnswerBody`; источники — карточки `TopicIcon sm` + название; плашка демо-режима;
  - кнопка «Новый вопрос» (`chat.reset`) — очищает ленту.
- [ ] **Step 4: Проверка в браузере** (без расхода квоты: `DEMO_MODE=fallback` или кэш): нажатие примера отправляет вопрос; двойной щелчок даёт один запрос (лог сервера / вкладка Network); этапы сменяются; ответ проявляется; «Новый вопрос» возвращает кнопки; `/ru?q=тест` подставляет текст в поле.
- [ ] **Step 5:** Коммит `feat(web): чат для показа — примеры, этапы, проявление ответа`.

### Task 6: Страница статьи

**Files:**
- Modify: `web/lib/content/links.ts`, `web/tests/content.test.ts`, `web/components/ArticleView.tsx`

**Interfaces:**
- Produces: `renderSafeMarkdown(markdown: string, sourceCount = 0)` — дополнительно заменяет `[n]` (1 ≤ n ≤ `sourceCount`, вне кода) на `<a href="#source-n" class="source-ref">[n]</a>`; `renderMarkdown(md, sourceCount?)` в `load.ts` пробрасывает.

- [ ] **Step 1: Падающие тесты:** `[2]` при 5 источниках → `href="#source-2"`; `[7]` при 5 → без ссылки; `` `[1]` `` (код) → без ссылки; `[1]` при `sourceCount = 0` → без ссылки.
- [ ] **Step 2:** FAIL → реализовать (в `walkTokens`/renderer для текстовых узлов, не в коде) → PASS.
- [ ] **Step 3:** `ArticleView`: шапка с `TopicIcon lg`, заголовок 36 px, плашки даты и статуса; тело `max-w-[70ch]`; первый раздел («Кратко»/요약/In short) — в блоке `bg-tint rounded-2xl`; источники — нумерованные карточки `id="source-n"` с доменом (`new URL(url).hostname` без `www.`); внизу предупреждение и кнопка `article.askAi` → `/{locale}?q=<article.askQuestion с title>`.
- [ ] **Step 4:** Браузер: клик `[2]` прокручивает к источнику 2; «Спросить AI» открывает главную с вопросом в поле.
- [ ] **Step 5:** Коммит `feat(web): страница статьи — якоря источников и переход в чат`.

### Task 7: Сценарий показа и итоговая проверка

**Files:**
- Modify: `docs/demo.md`

- [ ] **Step 1:** `docs/demo.md`: вопросы — через кнопки-примеры; шаг «статья → Спросить AI»; совет прогнать кнопки на репетиции (кэш на показе).
- [ ] **Step 2:** Все проверки из Global Constraints; браузер 1366×768, 1920×1080, 375 px на трёх языках; скриншоты до/после (до — `main`/текущая сборка) в scratchpad для описания PR.
- [ ] **Step 3:** Прогон сценария: с Gemini, если квота позволяет, иначе `DEMO_MODE=fallback`; результат — в отчёт.
- [ ] **Step 4:** Коммит `docs(demo): сценарий показа с кнопками-примерами`; итоговое ревью ветки; push; PR.
