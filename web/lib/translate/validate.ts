import { isLocale, type Locale } from "@/i18n/routing";

/** Предел фото после декодирования base64 (спецификация: 4 МБ). */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
/** Предел фразы для голосового перевода. */
export const MAX_TEXT_CHARS = 1000;

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type ImageMime = (typeof IMAGE_TYPES)[number];

export type ImageRequest = { locale: Locale; mime: ImageMime; base64: string };
export type TextRequest = { from: Locale; to: Locale; text: string };

const DATA_URL = /^data:([a-z]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/]+={0,2})$/;

function decodedBytes(base64: string): number {
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return (base64.length / 4) * 3 - padding;
}

export function validateImageRequest(
  body: unknown,
): { ok: true; value: ImageRequest } | { ok: false; error: "invalid" | "tooLarge" | "type" } {
  if (typeof body !== "object" || body === null) return { ok: false, error: "invalid" };
  const { locale, image } = body as { locale?: unknown; image?: unknown };
  if (!isLocale(locale) || typeof image !== "string") return { ok: false, error: "invalid" };
  const match = DATA_URL.exec(image);
  if (!match || match[2].length % 4 !== 0) return { ok: false, error: "invalid" };
  const [, mime, base64] = match;
  if (!(IMAGE_TYPES as readonly string[]).includes(mime)) return { ok: false, error: "type" };
  if (decodedBytes(base64) > MAX_IMAGE_BYTES) return { ok: false, error: "tooLarge" };
  return { ok: true, value: { locale, mime: mime as ImageMime, base64 } };
}

export function validateTextRequest(
  body: unknown,
): { ok: true; value: TextRequest } | { ok: false; error: "invalid" | "empty" | "tooLong" } {
  if (typeof body !== "object" || body === null) return { ok: false, error: "invalid" };
  const { from, to, text } = body as { from?: unknown; to?: unknown; text?: unknown };
  if (!isLocale(from) || !isLocale(to) || from === to || typeof text !== "string") return { ok: false, error: "invalid" };
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, error: "empty" };
  if (trimmed.length > MAX_TEXT_CHARS) return { ok: false, error: "tooLong" };
  return { ok: true, value: { from, to, text: trimmed } };
}
