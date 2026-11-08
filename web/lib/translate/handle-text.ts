import { cacheKey, type AnswerCache } from "@/lib/chat/cache";
import type { GeminiCall } from "@/lib/chat/gemini";
import { buildTextPrompt } from "./prompt";
import { runWithModels } from "./run";
import { validateTextRequest } from "./validate";

export type TextDeps = {
  call: GeminiCall | null;
  limiter: { check(key: string): boolean };
  key: string;
  models: string[];
  /** Одинаковые фразы (с репетиции) переводятся из кэша и не тратят квоту. */
  cache: AnswerCache<string>;
  now?: () => number;
};

export type TextTranslateResult =
  | { status: 200; json: { translation: string } }
  | { status: 400 | 429 | 503; json: { error: "invalid" | "empty" | "tooLong" | "rateLimit" | "unavailable" } };

/** Сценарий POST /api/translate-text без Next.js. */
export async function handleTextTranslate(body: unknown, deps: TextDeps): Promise<TextTranslateResult> {
  const parsed = validateTextRequest(body);
  if (!parsed.ok) return { status: 400, json: { error: parsed.error } };
  const { from, to, text } = parsed.value;
  const key = `${from}>${cacheKey(to, text)}`;
  const cached = deps.cache.get(key);
  if (cached) return { status: 200, json: { translation: cached } };
  if (!deps.limiter.check(deps.key)) return { status: 429, json: { error: "rateLimit" } };
  if (deps.call === null) return { status: 503, json: { error: "unavailable" } };

  const raw = await runWithModels(deps.call, deps.models, buildTextPrompt(from, to, text), deps.now);
  const translation = raw?.trim();
  if (!translation) return { status: 503, json: { error: "unavailable" } };
  deps.cache.set(key, translation);
  return { status: 200, json: { translation } };
}
