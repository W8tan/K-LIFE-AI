import type { Locale } from "@/i18n/routing";
import { createAnswerCache } from "@/lib/chat/cache";
import { createGeminiCall, modelsFromEnv } from "@/lib/chat/gemini";
import { handleChat } from "@/lib/chat/handle";
import { clientKey, createRateLimiter } from "@/lib/chat/rate-limit";
import { loadTopics } from "@/lib/content/load";
import type { Topic } from "@/lib/content/topics";

// Один ограничитель на процесс сервера: 10 вопросов в минуту с адреса.
const limiter = createRateLimiter(10, 60_000);
// Ответы модели на одинаковые вопросы — сутки, до 200 штук: экономит бесплатную квоту Gemini.
const answerCache = createAnswerCache();

const topicsCache = new Map<Locale, Topic[]>();
function topicsFor(locale: Locale): Topic[] {
  if (!topicsCache.has(locale)) topicsCache.set(locale, loadTopics(locale));
  return topicsCache.get(locale)!;
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  // Ключ читается только здесь, на сервере, и никуда не возвращается.
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const result = await handleChat(body, {
    topics: topicsFor,
    call: apiKey ? createGeminiCall(apiKey) : null,
    demoMode: process.env.DEMO_MODE?.trim() === "fallback",
    limiter,
    key: clientKey(request.headers),
    models: modelsFromEnv(process.env.GEMINI_MODEL),
    cache: answerCache,
  });
  return Response.json(result.json, { status: result.status });
}
