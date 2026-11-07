import type { Topic } from "@/lib/content/topics";
import type { ChatSource } from "./types";

const MARKER_RE = /\[\[\s*([^\]]+?)\s*\]\]/g;

/**
 * Заменяет [[slug]] известных тем на «Название», выдуманные маркеры удаляет.
 * Источники — без повторов, в порядке первого упоминания.
 */
export function extractCitations(answer: string, known: Topic[]): { text: string; sources: ChatSource[] } {
  const bySlug = new Map(known.map((t) => [t.slug, t]));
  const sources: ChatSource[] = [];
  const text = answer.replace(MARKER_RE, (_, raw: string) => {
    const topic = bySlug.get(raw.trim().toLowerCase());
    if (!topic) return "";
    if (!sources.some((s) => s.slug === topic.slug)) sources.push({ slug: topic.slug, title: topic.title });
    return `«${topic.title}»`;
  });
  return { text: text.trim(), sources };
}
