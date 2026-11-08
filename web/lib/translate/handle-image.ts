import type { GeminiCall } from "@/lib/chat/gemini";
import { parseImageResult, type ImageResult } from "./parse";
import { buildImagePrompt } from "./prompt";
import { runWithModels } from "./run";
import { validateImageRequest } from "./validate";

export type ImageDeps = {
  /** null — ключа нет. */
  call: GeminiCall | null;
  limiter: { check(key: string): boolean };
  key: string;
  models: string[];
  now?: () => number;
};

export type ImageErrorCode = "invalid" | "tooLarge" | "type" | "rateLimit" | "unavailable" | "unparsable";

export type ImageTranslateResult =
  | { status: 200; json: ImageResult }
  | { status: 400 | 429 | 503; json: { error: ImageErrorCode } };

/** Сценарий POST /api/translate-image без Next.js. Фото не сохраняется, не кэшируется и не пишется в лог. */
export async function handleImageTranslate(body: unknown, deps: ImageDeps): Promise<ImageTranslateResult> {
  const parsed = validateImageRequest(body);
  if (!parsed.ok) return { status: 400, json: { error: parsed.error } };
  if (!deps.limiter.check(deps.key)) return { status: 429, json: { error: "rateLimit" } };
  if (deps.call === null) return { status: 503, json: { error: "unavailable" } };

  const { locale, mime, base64 } = parsed.value;
  const raw = await runWithModels(deps.call, deps.models, { ...buildImagePrompt(locale), inlineImage: { mime, base64 } }, deps.now);
  if (raw === null) return { status: 503, json: { error: "unavailable" } };
  const result = parseImageResult(raw);
  if (!result || !result.translation) {
    console.warn("[translate-image] ответ модели не разобран");
    return { status: 503, json: { error: "unparsable" } };
  }
  return { status: 200, json: result };
}
