import { TOPIC_SLUGS } from "@/lib/content/topics";

export type KeyFact = { label: string; value: string };

/** Перевод документа по фото — то, что показывает экран «Фото». */
export type ImageResult = {
  sourceLanguage: string;
  translation: string;
  summary: string;
  actions: string[];
  keyFacts: KeyFact[];
  topic?: string;
};

const isText = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

/** Вырезает JSON-объект из ответа модели (бывает в ```json``` или с текстом вокруг) и проверяет поля. */
export function parseImageResult(raw: string): ImageResult | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
  if (typeof data !== "object" || data === null) return null;
  const d = data as Record<string, unknown>;
  // Пустой список «что делать» модель иногда просто опускает — это не повод терять перевод.
  if (d.actions === undefined) d.actions = [];
  if (!isText(d.translation) || !Array.isArray(d.actions)) return null;

  const keyFacts = Array.isArray(d.keyFacts)
    ? d.keyFacts.filter((f): f is KeyFact => typeof f === "object" && f !== null && isText((f as KeyFact).label) && isText((f as KeyFact).value))
    : [];
  const result: ImageResult = {
    sourceLanguage: isText(d.sourceLanguage) ? d.sourceLanguage : "",
    translation: d.translation,
    summary: isText(d.summary) ? d.summary : "",
    actions: d.actions.filter(isText),
    keyFacts: keyFacts.map(({ label, value }) => ({ label, value })),
  };
  if (typeof d.topic === "string" && (TOPIC_SLUGS as readonly string[]).includes(d.topic)) result.topic = d.topic;
  return result;
}
