import type { Locale } from "@/i18n/routing";

export type ChatTurn = { role: "user" | "model"; text: string };

export type ChatRequest = { locale: Locale; message: string; history: ChatTurn[] };

export type ChatSource = { slug: string; title: string };

export type ChatAnswer = { answer: string; sources: ChatSource[]; mode: "ai" | "fallback" };

export type ChatErrorCode = "empty" | "tooLong" | "invalid" | "rateLimit";

export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_HISTORY = 6;
export const MAX_HISTORY_TURN_LENGTH = 4000;
