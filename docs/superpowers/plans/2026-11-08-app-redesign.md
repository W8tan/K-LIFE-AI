# Мобильный редизайн для показа — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** приложение в виде телефона: 5 разделов (Работа, Быт, AI, Аренда, Б/у), демо-объявления, перевод по фото и голосу.

**Architecture:** каркас приложения (`AppShell`: рамка телефона на ноутбуке, шапка, нижняя панель) оборачивает страницы разделов в `app/[locale]/(app)/…`. Логика — чистые модули с тестами: конфигурация вкладок, объявления (данные, фильтры, хранилище своих), перевод (проверка входа, промпт, разбор JSON). Серверные `translate-*` используют существующие цепочку Gemini, лимит и кэш.

**Tech Stack:** Next.js 16, React 19, next-intl, Tailwind 4, lucide-react, @google/genai, `next/og` (картинки-примеры), `qrcode` (QR-код), Web Speech API, Vitest.

**Spec:** [docs/superpowers/specs/2026-11-08-app-redesign-design.md](../specs/2026-11-08-app-redesign-design.md)

## Global Constraints

- Адреса: `/{locale}/ai` (первый; `/{locale}` → `/{locale}/ai` с сохранением `?q=`), `/{locale}/work`, `/{locale}/life`, `/{locale}/rent`, `/{locale}/used`, `/{locale}/topics/{slug}`.
- Ноутбук ≥ 1024 px: рамка ≈ 400 × 820 px по центру, слева логотип и «K-Life AI», справа QR «Попробуйте на телефоне»; уже — во весь экран.
- Кнопки панели (фон / текст): Работа `#DBEAFE`/`#1D4ED8` (`Briefcase`), Быт `#DCFCE7`/`#15803D` (`House`), Аренда `#FEF3C7`/`#B45309` (`KeyRound`), Б/у `#FCE7F3`/`#BE185D` (`Recycle`); выбранная — обводка `currentColor`; AI — круг с градиентом `#2563EB` → `#38BDF8`, без подписи, поверх панели между Быт и Аренда.
- Темы по вкладкам: work — part-time-work, labor-rights, job-search; life — alien-registration, bank-and-phone, health-insurance + карточка 112 · 119 · 1345 (→ emergency-help); rent — housing-rent.
- Примеры объявлений: 8 job, 8 rent, 10 used; title/description на ru/ko/en; почасовая оплата ≥ 10 320 ₩.
- Свои объявления — только `localStorage`, фото ≤ 1024 px JPEG; метка «Демо: примеры объявлений».
- `translate-image`: JPEG/PNG/WebP data URL ≤ 4 МБ; ответ модели — JSON `{ sourceLanguage, translation, summary, actions, keyFacts, topic? }`; фото не кэшируются и не сохраняются.
- `translate-text`: `{ from, to, text 1–1000 }` → `{ translation }`, кэш; `from/to ∈ {ru, ko, en}`, `from ≠ to`.
- Лимит 10/мин на IP общий для чата и переводов; таймаут и цепочка моделей — как в чате; при недоступности Gemini — «Перевод сейчас недоступен».
- Не меняются: `/api/chat` и `web/lib/chat/{handle,cache,citations,prompt,fallback,validate-request}.ts`, `web/content/topics/*`, `presentation/*`.
- Новые зависимости — только `qrcode` (+ `@types/qrcode`).
- Проверки: `npm --prefix web run lint`, `npm --prefix web test`, `npx --prefix web tsc -p web --noEmit`, `npm --prefix web run build`, `uv run python scripts/validate.py`, `uv run python -m unittest discover -s tests`.

## Review Focus

1. **Фото на 4 МБ в своём объявлении переполняет `localStorage`** → сообщение «Не хватает места», объявление без фото не теряется, приложение не падает (тест в задаче 3).
2. **Gemini вернул не-JSON или JSON без полей для фото** → понятное сообщение «Не удалось разобрать документ», без падения (тест в задаче 6).
3. **Старые ссылки `/ru` и `/ru?q=…` (кнопка «Спросить AI» в статье)** → открывают `/ru/ai` с тем же вопросом (тест в задаче 1).
4. **`from = to` или неизвестный язык в переводе текста** → 400, без вызова модели (тест в задаче 7).
5. **Пустой поиск / фильтр без результатов** → сообщение «Ничего не найдено», а не пустой экран (тест в задаче 3 — `filterListings` возвращает `[]`; UI-сообщение — проверка в задаче 4).

---

### Task 1: Каркас приложения — вкладки, рамка телефона, адреса

**Files:**
- Create: `web/lib/app/tabs.ts`, `web/components/app/{AppShell,PhoneFrame,BottomBar,SectionHeader}.tsx`, `web/app/[locale]/(app)/layout.tsx`, `web/app/[locale]/(app)/{ai,work,life,rent,used}/page.tsx` (пока заглушки с заголовком), `web/tests/tabs.test.ts`
- Modify: `web/app/[locale]/page.tsx` (→ redirect), `web/app/[locale]/topics/[slug]/page.tsx` (перенести в `(app)`), `web/messages/*.json` (`tabs.*`, `shell.*`), `web/package.json` (`qrcode`)

**Interfaces:**
- Produces: `type TabId = "work" | "life" | "rent" | "used"`; `TABS: { id: TabId; href: string; icon: LucideIcon; bg: string; fg: string; labelKey: string }[]` (порядок work, life, rent, used); `TAB_TOPICS: Record<"work" | "life" | "rent", TopicSlug[]>`; `aiRedirectTarget(locale: string, q: string | null): string`; `AppShell({ children })`; `SectionHeader({ title, demo? })`.

- [ ] **Step 1: Падающие тесты** `tabs.test.ts`: 4 вкладки в порядке work/life/rent/used с цветами из Global Constraints; каждая тема из `TOPIC_SLUGS`, кроме `emergency-help`, ровно в одной вкладке `TAB_TOPICS`; `aiRedirectTarget("ru", null)` → `/ru/ai`; `aiRedirectTarget("ru", "Как ARC?")` → `/ru/ai?q=%D0%9A…` (через `URLSearchParams`); пустой `q` → без параметра.
- [ ] **Step 2:** FAIL → реализовать `tabs.ts` → PASS.
- [ ] **Step 3:** `npm --prefix web install qrcode @types/qrcode`; `PhoneFrame` — на ≥ 1024 px три колонки (слева логотип/название/подзаголовок, центр рамка 400 × 820 со скруглением 40 px и тенью, справа QR из `QRCode.toDataURL(window.location.origin + "/" + locale)` и подпись `shell.tryOnPhone`); уже — только содержимое; `BottomBar` — 4 плитки (`TABS`), выбранная по `usePathname`, круг AI 56 px поверх панели (ссылка на `/ai`); `SectionHeader` — заголовок, `LanguageSwitcher` (компактный), метка `shell.demoBadge` при `demo`.
- [ ] **Step 4:** `/{locale}` → `redirect(aiRedirectTarget(locale, searchParams.q))`; статья — внутри `(app)`; кнопка статьи «Спросить AI» ведёт на `/ai?q=…`.
- [ ] **Step 5: Проверка:** тесты, lint, tsc, build; браузер 1366×768: рамка, панель, круг AI; 375 px — без рамки; `/ru?q=тест` → `/ru/ai?q=тест`.
- [ ] **Step 6:** Коммит `feat(web): каркас мобильного приложения — вкладки и рамка телефона`.

### Task 2: Разделы справочника и AI-чат внутри каркаса

**Files:**
- Create: `web/components/app/{TopicList,EmergencyCard}.tsx`
- Modify: `web/app/[locale]/(app)/{work,life,rent,ai}/page.tsx`, `web/components/Chat.tsx` (вписать в экран телефона: высота ленты по экрану, без карточки-обёртки)

**Interfaces:**
- Consumes: `TAB_TOPICS`, `TopicIcon`, `Chat`.
- Produces: `TopicList({ slugs: TopicSlug[], locale })`; `EmergencyCard()` — ссылки `tel:112`, `tel:119`, `tel:1345` + ссылка на emergency-help.

- [ ] **Step 1:** `work` — переключатель «Вакансии / Справочник» (пока вакансии — заглушка), справочник — `TopicList(TAB_TOPICS.work)`; `life` — `TopicList(TAB_TOPICS.life)` + `EmergencyCard`; `rent` — «Объявления / Как снять жильё»; `ai` — переключатель режимов `💬 Чат · 📷 Фото · 🎙 Голос` (фото/голос — заглушки) и `Chat`.
- [ ] **Step 2:** Тексты `sections.*` на 3 языках; тест ключей сообщений расширить.
- [ ] **Step 3: Проверка:** тесты, build; браузер: все 5 разделов на ru/ko/en, статья открывается из раздела и возвращается назад, `tel:`-ссылки в карточке.
- [ ] **Step 4:** Коммит `feat(web): разделы справочника и AI-чат в каркасе`.

### Task 3: Объявления — данные и логика

**Files:**
- Create: `web/lib/listings/{types,load,filter,own-store}.ts`, `web/content/listings/{job,rent,used}.json`, тесты `web/tests/listings/{data,filter,own-store}.test.ts`

**Interfaces:**
- Produces: `Listing`, `ListingKind` (как в спецификации, раздел 3); `loadListings(kind, locale): Listing[]` (примеры, текст на языке `locale`); `filterListings(items, { query?, city?, visa?, rentType?, maxMonthly?, freeOnly? }): Listing[]` (новые сверху); `ownStore(storage = window.localStorage)`: `{ list(kind): Listing[]; add(listing): { ok: true } | { ok: false; reason: "quota" | "unavailable" }; remove(id): void }`.

- [ ] **Step 1: Падающие тесты:**
  - data: 8/8/10 примеров; у каждого `title`/`description` на ru/ko/en непустые; `job.visas` не пуст; почасовые вакансии ≥ 10 320; уникальные `id`; нет телефонов/e-mail в текстах (регулярка `\d{2,3}-\d{3,4}-\d{4}|@`).
  - filter: поиск без учёта регистра по названию и описанию; город; виза; тип жилья; `maxMonthly`; `freeOnly`; сортировка по `createdAt` убыв.; ничего не найдено → `[]`.
  - own-store (с поддельным `Storage`): добавить → в списке с `own: true`; удалить; `setItem` бросает `QuotaExceededError` → `{ ok:false, reason:"quota" }`, прежние объявления на месте; хранилище бросает при доступе → `list` = `[]`, `add` → `"unavailable"`.
- [ ] **Step 2:** FAIL → JSON-примеры (правдоподобные, вымышленные) и модули → PASS.
- [ ] **Step 3:** Коммит `feat(web): демо-объявления — примеры, поиск, свои объявления`.

### Task 4: Объявления — интерфейс

**Files:**
- Create: `web/components/listings/{ListingFeed,ListingCard,ListingDetail,ListingForm,ListingFilters,ListingArt}.tsx`, `web/lib/listings/image.ts`
- Modify: `web/app/[locale]/(app)/{work,rent,used}/page.tsx`, `web/messages/*.json` (`listings.*`)

**Interfaces:**
- Consumes: всё из задачи 3; `SectionHeader({ demo: true })`.
- Produces: `resizeImage(file: File, max = 1024): Promise<string>` (canvas → JPEG data URL, качество 0.8); `ListingArt({ kind, seed })` — иллюстрация в цвете раздела с иконкой.

- [ ] **Step 1:** Лента: поиск + фильтры (по разделу), карточки (иллюстрация или фото, цена в ₩, район, для вакансий — визы), «Ничего не найдено»; кнопка «+» (`listings.post*`).
- [ ] **Step 2:** Подробно (нижний лист): все поля; «Откликнуться»/«Написать» → сообщение `listings.demoNotice`; «Спросить AI» → `/ai?q=` с вопросом из `listings.askAi.{job,rent,used}`; плашки безопасности (job → job-search, rent → housing-rent).
- [ ] **Step 3:** Форма: название, цена (+ единица), город, район, описание, фото (`resizeImage`); результат `add` → сообщения `listings.saved` / `listings.quota` / `listings.unavailable`; свои — сверху с меткой «Ваше» и кнопкой удаления.
- [ ] **Step 4: Проверка в браузере:** 3 ленты × 3 языка; фильтры; «Ничего не найдено»; подробно; «Спросить AI» открывает чат с вопросом; размещение с фото и удаление; перезагрузка — своё объявление на месте.
- [ ] **Step 5:** Коммит `feat(web): интерфейс объявлений — лента, фильтры, карточка, размещение`.

### Task 5: Перевод — общий серверный слой

**Files:**
- Create: `web/lib/translate/{validate,prompt,parse,run}.ts`, тесты `web/tests/translate/*.test.ts`

**Interfaces:**
- Consumes: `createGeminiCall`, `modelsFromEnv`, `GeminiError`, `createRateLimiter`, `createAnswerCache` (как образец; для текста — свой кэш строк).
- Produces:
  - `validateImageRequest(body): { ok: true; value: { locale; mime; base64 } } | { ok: false; error: "invalid" | "tooLarge" | "type" }` (≤ 4 МБ после декодирования; JPEG/PNG/WebP);
  - `validateTextRequest(body): { ok: true; value: { from; to; text } } | { ok: false; error: "invalid" | "empty" | "tooLong" }`;
  - `parseImageResult(raw: string): ImageResult | null` — вырезает JSON из ответа (в т. ч. из ```json```), проверяет поля, `topic` только из `TOPIC_SLUGS`;
  - `runWithModels(call, models, request, now?)` — цепочка с бюджетом 20 с (как в `handleChat`), возвращает текст или `null`;
  - расширение `GeminiCallParams` полем `parts` для изображения — **Ruling-кандидат:** `gemini.ts` меняется минимально (необязательный параметр `inlineImage?: { mime; base64 }`), `/api/chat` не затрагивается.

- [ ] **Step 1: Падающие тесты:** валидация (тип, 4 МБ+1 байт → tooLarge, битый data URL → invalid; текст: `from=to` → invalid, неизвестный язык → invalid, пусто, 1001 символ); `parseImageResult`: чистый JSON, JSON в ```json```, лишний текст вокруг, нет `translation` → `null`, `topic: "fake"` → без `topic`, `actions` не массив → `null`; `runWithModels`: первая модель 429 → вторая отвечает; все падают → `null`.
- [ ] **Step 2:** FAIL → реализовать → PASS; существующие тесты `gemini.test.ts` зелёные.
- [ ] **Step 3:** Коммит `feat(web): общий слой перевода — проверка, промпт, разбор ответа`.

### Task 6: Перевод по фото

**Files:**
- Create: `web/app/api/translate-image/route.ts`, `web/app/samples/[id]/route.tsx` (картинки-примеры через `ImageResponse` с шрифтом Noto Sans KR из `@fontsource` `.woff`), `web/components/ai/PhotoTranslate.tsx`, тест `web/tests/translate/image-route.test.ts`
- Modify: `web/app/[locale]/(app)/ai/page.tsx`, `web/messages/*.json` (`photo.*`)

**Interfaces:**
- Consumes: задача 5.
- Produces: `POST /api/translate-image` → `200 ImageResult` | `400 {error}` | `429 {error:"rateLimit"}` | `503 {error:"unavailable"}`; примеры `GET /samples/{rent-notice|bank-sms|nhis-bill}` → PNG.

- [ ] **Step 1: Падающий тест** обработчика (логика вынесена в `handleImageTranslate(body, deps)`): лимит → 429 без вызова модели; неверное фото → 400; модель вернула мусор → 503 `unparsable`; успех → поля; фото не попадает в лог/кэш.
- [ ] **Step 2:** FAIL → реализовать → PASS.
- [ ] **Step 3:** Примеры: 3 вымышленных документа на корейском (уведомление арендодателя о повышении 월세 и сроке, SMS банка о блокировке карты с подозрительной ссылкой, квитанция NHIS с суммой и сроком 10-го) — 900 × 1200 PNG.
- [ ] **Step 4:** `PhotoTranslate`: «Сфотографировать» (`capture="environment"`), «Выбрать фото», 3 кнопки «Пример»; подсказка приватности; этапы ожидания; результат: перевод, «Что это и что делать», ключевые факты (суммы, даты), карточка статьи при `topic`; ошибки на языке интерфейса.
- [ ] **Step 5: Проверка:** тесты, build; браузер: пример `rent-notice` → перевод на ru/ko/en (с настоящим Gemini — если позволяет квота, иначе отметить в отчёте).
- [ ] **Step 6:** Коммит `feat(web): перевод документа по фото с примерами`.

### Task 7: Перевод речи

**Files:**
- Create: `web/app/api/translate-text/route.ts`, `web/components/ai/VoiceTranslate.tsx`, `web/lib/translate/speech.ts`, тест `web/tests/translate/text-route.test.ts`
- Modify: `web/app/[locale]/(app)/ai/page.tsx`, `web/messages/*.json` (`voice.*`)

**Interfaces:**
- Produces: `POST /api/translate-text` → `200 { translation }` | 400 | 429 | 503; `SPEECH_LANG: Record<Locale, "ru-RU" | "ko-KR" | "en-US">`; `isSpeechSupported(): boolean`.

- [ ] **Step 1: Падающий тест** `handleTextTranslate`: `from=to` → 400 без вызова модели; повтор той же фразы → из кэша (модель вызвана 1 раз); лимит → 429; все модели падают → 503.
- [ ] **Step 2:** FAIL → реализовать → PASS.
- [ ] **Step 3:** `VoiceTranslate`: пара языков (по умолчанию локаль ⇄ ko), «⇄»; большая кнопка микрофона — `SpeechRecognition` (`interimResults: true`, язык из `SPEECH_LANG`), промежуточный текст во время речи; конец фразы → запрос перевода → крупный перевод + `speechSynthesis` (язык перевода); без поддержки — поле ввода текста; ошибки микрофона — понятный текст.
- [ ] **Step 4: Проверка:** тесты, build; браузер (Chrome): поле ввода → перевод и озвучка; микрофон — если доступен в окружении проверки, иначе отметить в отчёте.
- [ ] **Step 5:** Коммит `feat(web): перевод речи — распознавание в браузере, перевод и озвучка`.

### Task 8: Сценарий показа, проверка, ревью, PR

- [ ] **Step 1:** `docs/demo.md`: новый ход показа — AI (чат-пример → фото-пример → голос), вкладки Работа (вакансия → «Спросить AI»), Аренда, Б/у (разместить своё с фото), Быт (экстренная карточка); честные оговорки про демо-объявления и квоту.
- [ ] **Step 2:** Все проверки Global Constraints; браузер 1366×768, 1920×1080, 375 px × 3 языка.
- [ ] **Step 3:** Итоговое ревью ветки свежим ревьюером; исправления Critical/Important с тестами.
- [ ] **Step 4:** Push и PR; merge — по отдельному разрешению владельца.
