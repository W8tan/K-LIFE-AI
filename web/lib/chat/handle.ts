import type { Locale } from "@/i18n/routing";
import type { Topic } from "@/lib/content/topics";
import { extractCitations } from "./citations";
import { fallbackAnswer } from "./fallback";
import { GeminiError, type GeminiCall } from "./gemini";
import { buildPrompt } from "./prompt";
import type { ChatAnswer, ChatErrorCode } from "./types";
import { validateChatRequest } from "./validate-request";

export const GEMINI_TIMEOUT_MS = 20_000;

export type ChatDeps = {
  topics: (locale: Locale) => Topic[];
  /** null — ключа нет, сразу демо-режим. */
  call: GeminiCall | null;
  /** DEMO_MODE=fallback — принудительный демо-режим. */
  demoMode: boolean;
  limiter: { check(key: string): boolean };
  key: string;
  model: string;
};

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

  try {
    const prompt = buildPrompt(request, topics);
    const raw = await deps.call({ ...prompt, model: deps.model, timeoutMs: GEMINI_TIMEOUT_MS });
    const { text, sources } = extractCitations(raw, topics);
    if (!text) return fallback();
    return { status: 200, json: { answer: text, sources, mode: "ai" } };
  } catch (error) {
    // Без подробностей и без ключа: только вид ошибки — для диагностики в логе сервера.
    const kind = error instanceof GeminiError ? error.kind : "unexpected";
    console.warn(`[chat] Gemini недоступен (${kind}) — демо-режим`);
    return fallback();
  }
}
