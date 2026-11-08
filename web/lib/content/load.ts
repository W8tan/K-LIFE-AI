import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { Locale } from "@/i18n/routing";
import { renderSafeMarkdown } from "./links";
import { TOPIC_SLUGS, type Topic, type TopicSource } from "./topics";

/** Папка справочника: web/content. */
export const CONTENT_DIR = path.join(process.cwd(), "content");

function asString(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10); // YAML превращает 2026-11-08 в Date
  return value == null ? "" : String(value);
}

function asStringList(value: unknown): string[] {
  return Array.isArray(value) ? value.map(asString).filter(Boolean) : [];
}

function asSources(value: unknown): TopicSource[] {
  if (!Array.isArray(value)) return [];
  return value.map((s) => ({ title: asString(s?.title), url: asString(s?.url) }));
}

/** Статья темы на языке или null, если файла нет. */
export function loadTopic(locale: Locale, slug: string, dir: string = CONTENT_DIR): Topic | null {
  const file = path.join(dir, "topics", slug, `${locale}.md`);
  if (!existsSync(file)) return null;
  const { data, content } = matter(readFileSync(file, "utf-8"));
  return {
    slug: asString(data.slug),
    locale: asString(data.locale) as Locale,
    title: asString(data.title),
    summary: asString(data.summary),
    category: asString(data.category) as Topic["category"],
    keywords: asStringList(data.keywords),
    checked: asString(data.checked),
    status: asString(data.status) as Topic["status"],
    sources: asSources(data.sources),
    bodyMarkdown: content.trim(),
  };
}

/** Существующие статьи языка в порядке TOPIC_SLUGS. */
export function loadTopics(locale: Locale, dir: string = CONTENT_DIR): Topic[] {
  return TOPIC_SLUGS.map((slug) => loadTopic(locale, slug, dir)).filter((t): t is Topic => t !== null);
}

/** Markdown статьи → безопасный HTML (без сырого HTML и опасных ссылок). */
export function renderMarkdown(markdown: string, sourceCount = 0): string {
  return renderSafeMarkdown(markdown, sourceCount);
}
