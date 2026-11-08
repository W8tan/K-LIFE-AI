import { GoogleGenAI } from "@google/genai";
import type { PromptContent } from "./prompt";

export type GeminiErrorKind = "noKey" | "rateLimit" | "timeout" | "network" | "blocked" | "other";

export class GeminiError extends Error {
  constructor(
    public readonly kind: GeminiErrorKind,
    message: string,
    /** HTTP-статус ответа Gemini, если он был (для лога: 404 — нет модели, 503 — перегрузка). */
    public readonly status?: number,
  ) {
    super(message);
    this.name = "GeminiError";
  }
}

export type GeminiCallParams = {
  systemInstruction: string;
  contents: PromptContent[];
  model: string;
  timeoutMs: number;
};

/** Вызов модели: текст ответа или GeminiError. */
export type GeminiCall = (params: GeminiCallParams) => Promise<string>;

/** Минимальная часть SDK, которую мы используем (подменяется в тестах). */
export type GenerateFn = (request: {
  model: string;
  contents: PromptContent[];
  config: { systemInstruction: string; abortSignal: AbortSignal };
}) => Promise<{ text?: string; promptFeedback?: { blockReason?: string } }>;

function classify(error: unknown, timedOut: boolean): GeminiErrorKind {
  if (timedOut) return "timeout";
  const status = (error as { status?: unknown })?.status;
  if (status === 429) return "rateLimit";
  if (typeof status === "number") return "other";
  const message = String((error as Error)?.message ?? error).toLowerCase();
  if (error instanceof TypeError || /fetch failed|network|econn|enotfound|etimedout|socket/.test(message)) return "network";
  return "other";
}

/** Создаёт вызов Gemini по ключу. Ключ не попадает в тексты ошибок. */
export function createGeminiCall(apiKey: string, generate?: GenerateFn): GeminiCall {
  const run: GenerateFn =
    generate ??
    (async (request) => {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent(request);
      return { text: response.text, promptFeedback: response.promptFeedback };
    });
  const hide = (text: string) => (apiKey ? text.split(apiKey).join("***") : text);

  return async ({ systemInstruction, contents, model, timeoutMs }) => {
    const controller = new AbortController();
    let timedOut = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
        reject(new Error("timeout"));
      }, timeoutMs);
    });
    try {
      const response = await Promise.race([
        run({ model, contents, config: { systemInstruction, abortSignal: controller.signal } }),
        timeout,
      ]);
      const text = response.text?.trim();
      if (!text) {
        const reason = response.promptFeedback?.blockReason ?? "empty response";
        throw new GeminiError("blocked", `Gemini returned no text (${reason})`);
      }
      return text;
    } catch (error) {
      if (error instanceof GeminiError) throw error;
      const status = (error as { status?: unknown })?.status;
      throw new GeminiError(
        classify(error, timedOut),
        hide(String((error as Error)?.message ?? error)),
        typeof status === "number" ? status : undefined,
      );
    } finally {
      clearTimeout(timer);
    }
  };
}

/**
 * Цепочка моделей по умолчанию: если модель перегружена (503), молчит или исчерпала
 * бесплатную дневную квоту (429 — квота своя у каждой модели), пробуем следующую.
 * Проверено 2026-11-08 с ключом владельца: 3.5-flash и 3.6-flash отвечали за 2–6 с, 3.7-flash —
 * с перебоями, 3.5-flash-lite и 3.1-flash-lite — за ~1 с; 3.8-flash перегружена (503),
 * 2.5-flash и 2.5-flash-lite сняты (404). Меняется через GEMINI_MODEL (список через запятую).
 */
export const DEFAULT_GEMINI_MODELS = [
  "gemini-3.5-flash",
  "gemini-3.6-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.7-flash", // с перебоями — последней
];

export function modelsFromEnv(value: string | undefined): string[] {
  const models = (value ?? "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  return models.length > 0 ? models : DEFAULT_GEMINI_MODELS;
}
