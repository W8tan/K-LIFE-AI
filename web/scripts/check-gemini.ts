// Проверка ключа Gemini владельца: npm run check:gemini (читает web/.env.local).
// Самодостаточный скрипт: только @google/genai, без алиасов проекта. Ключ не печатается.
import { GoogleGenAI } from "@google/genai";

const DEFAULT_MODEL = "gemini-3.8-flash"; // как DEFAULT_GEMINI_MODEL в lib/chat/gemini.ts

const apiKey = process.env.GEMINI_API_KEY?.trim();
const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;

if (!apiKey) {
  console.error("Ключ не найден: добавьте строку GEMINI_API_KEY=... в файл web/.env.local (образец — web/.env.example).");
  process.exit(1);
}

try {
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({ model, contents: "Reply with the single word OK." });
  const text = response.text?.trim() ?? "";
  if (!text) {
    console.error(`Модель ${model} ответила пустым текстом. Попробуйте другую модель в GEMINI_MODEL.`);
    process.exit(1);
  }
  console.log(`Ключ работает. Модель: ${model}. Ответ: ${text.slice(0, 40)}`);
} catch (error) {
  const status = (error as { status?: number }).status;
  const hints: Record<number, string> = {
    400: "запрос отклонён — проверьте имя модели в GEMINI_MODEL",
    401: "ключ неверный",
    403: "ключ неверный или у проекта нет доступа к Gemini API",
    404: "модель не найдена — укажите доступную модель в GEMINI_MODEL",
    429: "исчерпан бесплатный лимит — подождите или проверьте лимиты в Google AI Studio",
  };
  const hint = (status && hints[status]) || "нет связи с Gemini или неизвестная ошибка";
  const message = String((error as Error).message ?? error).split(apiKey).join("***");
  console.error(`Ошибка${status ? ` ${status}` : ""}: ${hint}.\n${message.slice(0, 300)}`);
  process.exit(1);
}
