import type { Locale } from "@/i18n/routing";
import type { ChatAnswer } from "./types";

/**
 * Ключ кэша: язык + вопрос без регистра, лишних пробелов и знаков в конце.
 * «Как оформить ARC?» и «  как   оформить arc» — один вопрос.
 */
export function cacheKey(locale: Locale, message: string): string {
  const normalized = message
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\s.,!?;:…。？！]+$/u, "");
  return `${locale}:${normalized}`;
}

export type AnswerCache<T = ChatAnswer> = {
  get(key: string): T | undefined;
  set(key: string, value: T): void;
};

/**
 * Кэш ответов модели в памяти процесса (LRU + срок жизни). Повтор вопроса — с репетиции или
 * от другого посетителя — отвечается сразу и не тратит маленькую бесплатную квоту Gemini.
 */
export function createAnswerCache<T = ChatAnswer>({
  max = 200,
  ttlMs = 24 * 60 * 60 * 1000,
  now = Date.now,
}: { max?: number; ttlMs?: number; now?: () => number } = {}): AnswerCache<T> {
  const entries = new Map<string, { value: T; expires: number }>();
  return {
    get(key) {
      const entry = entries.get(key);
      if (!entry) return undefined;
      if (now() >= entry.expires) {
        entries.delete(key);
        return undefined;
      }
      entries.delete(key); // переставить в конец: недавно использован
      entries.set(key, entry);
      return entry.value;
    },
    set(key, value) {
      entries.delete(key);
      entries.set(key, { value, expires: now() + ttlMs });
      while (entries.size > max) entries.delete(entries.keys().next().value!);
    },
  };
}
