import type { Topic } from "@/lib/content/topics";
import type { ChatSource } from "./types";

const MARKER_RE = /\[\[\s*([^\]]+?)\s*\]\]/g;

/**
 * Убирает маркеры [[slug]] из текста ответа; известные темы становятся источниками
 * (интерфейс показывает их ссылками под ответом), выдуманные отбрасываются.
 * Источники — без повторов, в порядке первого упоминания.
 */
export function extractCitations(answer: string, known: Topic[]): { text: string; sources: ChatSource[] } {
  const bySlug = new Map(known.map((t) => [t.slug, t]));
  const sources: ChatSource[] = [];
  const stripped = answer.replace(MARKER_RE, (_, raw: string) => {
    const topic = bySlug.get(raw.trim().toLowerCase());
    if (topic && !sources.some((s) => s.slug === topic.slug)) sources.push({ slug: topic.slug, title: topic.title });
    return "";
  });
  const text = stripped
    .split("\n")
    .map((line) =>
      line
        .replace(/[ \t]{2,}/g, " ") // двойные пробелы на месте маркера
        .replace(/[ \t]+([.,;:!?»)])/g, "$1") // пробел перед знаком препинания
        .trimEnd(),
    )
    .join("\n")
    .trim();
  return { text, sources };
}
