import { isLocale } from "@/i18n/routing";
import {
  MAX_HISTORY,
  MAX_HISTORY_TURN_LENGTH,
  MAX_MESSAGE_LENGTH,
  type ChatRequest,
  type ChatTurn,
} from "./types";

export type ValidationResult = { ok: true; value: ChatRequest } | { ok: false; error: "empty" | "tooLong" | "invalid" };

function isTurn(value: unknown): value is ChatTurn {
  if (typeof value !== "object" || value === null) return false;
  const { role, text } = value as Record<string, unknown>;
  return (role === "user" || role === "model") && typeof text === "string" && text.length <= MAX_HISTORY_TURN_LENGTH;
}

/** Проверка тела запроса POST /api/chat. Ничего не доверяет клиенту. */
export function validateChatRequest(body: unknown): ValidationResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { ok: false, error: "invalid" };
  const { locale, message, history = [] } = body as Record<string, unknown>;
  if (!isLocale(locale) || typeof message !== "string") return { ok: false, error: "invalid" };
  if (!Array.isArray(history) || history.length > MAX_HISTORY || !history.every(isTurn)) {
    return { ok: false, error: "invalid" };
  }
  const trimmed = message.trim();
  if (trimmed === "") return { ok: false, error: "empty" };
  if (trimmed.length > MAX_MESSAGE_LENGTH) return { ok: false, error: "tooLong" };
  return {
    ok: true,
    value: { locale, message: trimmed, history: history.map(({ role, text }) => ({ role, text })) },
  };
}
