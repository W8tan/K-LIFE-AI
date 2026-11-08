import { createGeminiCall, modelsFromEnv } from "@/lib/chat/gemini";
import { clientKey, createRateLimiter } from "@/lib/chat/rate-limit";
import { handleImageTranslate } from "@/lib/translate/handle-image";

// Фото дороже по квоте: 6 переводов в минуту с адреса.
const limiter = createRateLimiter(6, 60_000);

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  // Ключ читается только здесь, на сервере, и никуда не возвращается.
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const result = await handleImageTranslate(body, {
    call: apiKey ? createGeminiCall(apiKey) : null,
    limiter,
    key: clientKey(request.headers),
    models: modelsFromEnv(process.env.GEMINI_MODEL),
  });
  return Response.json(result.json, { status: result.status });
}
