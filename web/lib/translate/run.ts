import { GEMINI_TIMEOUT_MS, PER_MODEL_TIMEOUT_MS } from "@/lib/chat/handle";
import { GeminiError, type GeminiCall, type GeminiCallParams } from "@/lib/chat/gemini";

const MIN_ATTEMPT_MS = 1_000;

/**
 * Цепочка моделей с общим бюджетом 20 с — как в чате. Текст ответа или null, если не ответила ни одна.
 * В лог — только модель и вид ошибки (без фото и текста пользователя).
 */
export async function runWithModels(
  call: GeminiCall,
  models: string[],
  request: Omit<GeminiCallParams, "model" | "timeoutMs">,
  now: () => number = Date.now,
): Promise<string | null> {
  const deadline = now() + GEMINI_TIMEOUT_MS;
  for (const model of models) {
    const remaining = deadline - now();
    if (remaining < MIN_ATTEMPT_MS) break;
    try {
      return await call({ ...request, model, timeoutMs: Math.min(PER_MODEL_TIMEOUT_MS, remaining) });
    } catch (error) {
      const kind = error instanceof GeminiError ? error.kind : "unexpected";
      const status = error instanceof GeminiError && error.status ? ` HTTP ${error.status}` : "";
      console.warn(`[translate] ${model}: ${kind}${status}`);
      if (kind === "blocked") break;
    }
  }
  return null;
}
