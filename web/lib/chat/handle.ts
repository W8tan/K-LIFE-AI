import type { Locale } from "@/i18n/routing";
import type { Topic } from "@/lib/content/topics";
import { cacheKey, type AnswerCache } from "./cache";
import { extractCitations } from "./citations";
import { fallbackAnswer } from "./fallback";
import { GeminiError, type GeminiCall } from "./gemini";
import { buildPrompt } from "./prompt";
import type { ChatAnswer, ChatErrorCode } from "./types";
import { validateChatRequest } from "./validate-request";

/** Сколько пользователь ждёт ответа модели в сумме (спецификация: 20 с). */
export const GEMINI_TIMEOUT_MS = 20_000;
/** Сколько ждём одну модель цепочки, прежде чем перейти к следующей. */
export const PER_MODEL_TIMEOUT_MS = 12_000;

export type ChatDeps = {
  topics: (locale: Locale) => Topic[];
  /** null — ключа нет, сразу демо-режим. */
  call: GeminiCall | null;
  /** DEMO_MODE=fallback — принудительный демо-режим. */
  demoMode: boolean;
  limiter: { check(key: string): boolean };
  key: string;
  /** Модели по порядку: следующая — если предыдущая перегружена, молчит или упала. */
  models: string[];
  /** Часы (подменяются в тестах). */
  now?: () => number;
  /** Кэш ответов модели на одинаковые вопросы (без кэша — каждый раз к Gemini). */
  cache?: AnswerCache;
};

/** Меньше этого остатка бюджета новую модель не пробуем — ответа всё равно не успеть получить. */
const MIN_ATTEMPT_MS = 1_000;

export type ChatResult =
  | { status: 200; json: ChatAnswer }
  | { status: 400 | 429; json: { error: ChatErrorCode } };

/** Сценарий POST /api/chat без Next.js: проверка → лимит → Gemini или демо-режим. */
export async function handleChat(body: unknown, deps: ChatDeps): Promise<ChatResult> {
  const parsed = validateChatRequest(body);
  if (!parsed.ok) return { status: 400, json: { error: parsed.error } };
  if (!deps.limiter.check(deps.key)) return { status: 429, json: { error: "rateLimit" } };

  const request = parsed.value;
  const topics = deps.topics(request.locale);
  const fallback = (): ChatResult => ({
    status: 200,
    json: { ...fallbackAnswer(request.message, request.locale, topics), mode: "fallback" },
  });

  if (deps.demoMode || deps.call === null) return fallback();

  // Кэшируются только самостоятельные вопросы (без истории) и только ответы модели.
  const key = request.history.length === 0 && deps.cache ? cacheKey(request.locale, request.message) : null;
  const cached = key ? deps.cache!.get(key) : undefined;
  if (cached) return { status: 200, json: cached };

  const prompt = buildPrompt(request, topics);
  // Общий предел ожидания на всю цепочку — по реальному времени: быстрый отказ (429 дневной
  // квоты) почти не тратит бюджет, и очередь доходит до следующих моделей с их собственной квотой.
  const now = deps.now ?? Date.now;
  const deadline = now() + GEMINI_TIMEOUT_MS;
  for (const model of deps.models) {
    const remaining = deadline - now();
    if (remaining < MIN_ATTEMPT_MS) break;
    const timeoutMs = Math.min(PER_MODEL_TIMEOUT_MS, remaining);
    try {
      const raw = await deps.call({ ...prompt, model, timeoutMs });
      const { text, sources } = extractCitations(raw, topics);
      if (!text) return fallback();
      const json: ChatAnswer = { answer: text, sources, mode: "ai" };
      if (key) deps.cache!.set(key, json);
      return { status: 200, json };
    } catch (error) {
      // Без подробностей и без ключа: только модель и вид ошибки — для диагностики в логе сервера.
      const kind = error instanceof GeminiError ? error.kind : "unexpected";
      const status = error instanceof GeminiError && error.status ? ` HTTP ${error.status}` : "";
      console.warn(`[chat] ${model}: ${kind}${status}`);
      // Ответ, заблокированный фильтром, другая модель тоже не даст — сразу демо-режим.
      if (kind === "blocked") break;
    }
  }
  console.warn("[chat] Gemini недоступен — демо-режим");
  return fallback();
}
