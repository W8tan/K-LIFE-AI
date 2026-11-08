// Проверка ключа Gemini владельца: npm run check:gemini (читает web/.env.local).
// Самодостаточный скрипт: только @google/genai, без алиасов проекта. Ключ не печатается.
import { GoogleGenAI } from "@google/genai";

// Как DEFAULT_GEMINI_MODELS в lib/chat/gemini.ts.
const DEFAULT_MODELS = ["gemini-3.5-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.7-flash"];
const HINTS: Record<number, string> = {
  400: "запрос отклонён — проверьте имя модели",
  401: "ключ неверный",
  403: "ключ неверный или у проекта нет доступа к Gemini API",
  404: "модель не найдена или снята — укажите другую в GEMINI_MODEL",
  429: "исчерпан бесплатный лимит — подождите или проверьте лимиты в Google AI Studio",
  503: "модель сейчас перегружена у Google — приложение попробует следующую модель цепочки",
};

const apiKey = process.env.GEMINI_API_KEY?.trim();
const configured = (process.env.GEMINI_MODEL ?? "").split(",").map((m) => m.trim()).filter(Boolean);
const models = configured.length > 0 ? configured : DEFAULT_MODELS;

if (!apiKey) {
  console.error("Ключ не найден: добавьте строку GEMINI_API_KEY=... в файл web/.env.local (образец — web/.env.example).");
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });
let working = 0;
for (const model of models) {
  const started = Date.now();
  try {
    const response = await ai.models.generateContent({
      model,
      contents: "Reply with the single word OK.",
      config: { abortSignal: AbortSignal.timeout(20_000) },
    });
    const text = response.text?.trim() ?? "";
    const seconds = ((Date.now() - started) / 1000).toFixed(1);
    if (text) {
      working++;
      console.log(`✓ ${model}: работает (${seconds} с)`);
    } else {
      console.log(`✗ ${model}: пустой ответ`);
    }
  } catch (error) {
    const status = (error as { status?: number }).status;
    const timedOut = (error as Error).name === "TimeoutError" || (error as Error).name === "AbortError";
    const hint = timedOut ? "не ответила за 20 с (перегрузка)" : (status && HINTS[status]) || "нет связи или неизвестная ошибка";
    console.log(`✗ ${model}: ${status ?? ""} ${hint}`.replace(/\s+/g, " "));
  }
}

if (working === 0) {
  console.error("Ни одна модель не ответила. Чат будет работать в демо-режиме.");
  process.exit(1);
}
console.log(`Ключ работает: отвечают ${working} из ${models.length} моделей цепочки.`);
