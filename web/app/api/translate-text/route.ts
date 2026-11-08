import { createAnswerCache } from "@/lib/chat/cache";
import { createGeminiCall, modelsFromEnv } from "@/lib/chat/gemini";
import { clientKey, createRateLimiter } from "@/lib/chat/rate-limit";
import { handleTextTranslate } from "@/lib/translate/handle-text";

// Фразы короткие и частые: 20 в минуту с адреса; одинаковые — из кэша на сутки.
const limiter = createRateLimiter(20, 60_000);
const cache = createAnswerCache<string>({ max: 500 });

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  // Ключ читается только здесь, на сервере, и никуда не возвращается.
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const result = await handleTextTranslate(body, {
    call: apiKey ? createGeminiCall(apiKey) : null,
    limiter,
    key: clientKey(request.headers),
    models: modelsFromEnv(process.env.GEMINI_MODEL),
    cache,
  });
  return Response.json(result.json, { status: result.status });
}
