import type { Locale } from "@/i18n/routing";
import type { Topic } from "@/lib/content/topics";
import en from "@/messages/en.json";
import ko from "@/messages/ko.json";
import ru from "@/messages/ru.json";
import type { ChatSource } from "./types";

const TEXTS: Record<Locale, { found: string; none: string }> = {
  ru: ru.chat.fallback,
  ko: ko.chat.fallback,
  en: en.chat.fallback,
};

const MAX_TOPICS = 2;

/**
 * Демо-режим без модели: подбор тем по ключевым словам.
 * Ищем подстроку, а не слово: так находятся «월세는», «알바하고», «подрабатывать».
 */
export function fallbackAnswer(message: string, locale: Locale, topics: Topic[]): { answer: string; sources: ChatSource[] } {
  const text = message.toLowerCase();
  const scored = topics
    .map((topic, order) => ({
      topic,
      order,
      score: topic.keywords.filter((k) => k && text.includes(k.toLowerCase())).length,
    }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, MAX_TOPICS);

  if (scored.length === 0) return { answer: TEXTS[locale].none, sources: [] };
  const sources = scored.map(({ topic }) => ({ slug: topic.slug, title: topic.title }));
  const titles = sources.map((s) => `«${s.title}»`).join(", ");
  return { answer: TEXTS[locale].found.replace("{topics}", titles), sources };
}
