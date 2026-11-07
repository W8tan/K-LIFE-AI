import { locales, type Locale } from "@/i18n/routing";
import { isSafeHref, markdownHrefs } from "./links";
import { OFFICIAL_DOMAINS, REQUIRED_SECTIONS, type Topic } from "./topics";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
// Тег или комментарий HTML: "<" перед буквой, "/" или "!". "< 100" и "a < b" не задевает; "a<b c" выглядит
// как тег <b> — сравнения в статьях пишем с пробелами.
const RAW_HTML_RE = /<(?:[a-z][a-z0-9-]*[\s/>]|\/[a-z]|!--)/i;

/** https-ссылка на официальный сайт из списка (сам домен или его поддомен). */
export function isOfficialUrl(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  const host = parsed.hostname.toLowerCase();
  return OFFICIAL_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

function hasSection(markdown: string, title: string): boolean {
  return markdown.split("\n").some((line) => line.trim() === `## ${title}`);
}

/** Ошибки набора версий одной темы (пустой список — тема в порядке). */
export function validateTopicSet(slug: string, byLocale: Partial<Record<Locale, Topic>>): string[] {
  const errors: string[] = [];
  let referenceUrls: string | null = null;

  for (const locale of locales) {
    const topic = byLocale[locale];
    const where = `${slug}/${locale}`;
    if (!topic) {
      errors.push(`${slug}: missing locale ${locale}`);
      continue;
    }
    if (topic.slug !== slug) errors.push(`${where}: slug '${topic.slug}' != '${slug}'`);
    if (topic.locale !== locale) errors.push(`${where}: locale '${topic.locale}' != '${locale}'`);
    if (!topic.title.trim()) errors.push(`${where}: empty title`);
    if (!topic.summary.trim()) errors.push(`${where}: empty summary`);
    if (topic.category !== "work" && topic.category !== "life") errors.push(`${where}: category must be work|life`);
    if (topic.keywords.length === 0) errors.push(`${where}: empty keywords`);
    if (!DATE_RE.test(topic.checked)) errors.push(`${where}: checked must be YYYY-MM-DD`);
    if (topic.status !== "draft" && topic.status !== "verified") errors.push(`${where}: status must be draft|verified`);
    if (topic.sources.length === 0) errors.push(`${where}: no sources`);
    for (const source of topic.sources) {
      if (!source.title.trim()) errors.push(`${where}: source without title (${source.url})`);
      if (!isOfficialUrl(source.url)) errors.push(`${where}: source not official: ${source.url}`);
    }
    // Markdown статьи выводится как HTML: сырой HTML (скрипты, обработчики) в статье запрещён.
    if (RAW_HTML_RE.test(topic.bodyMarkdown)) errors.push(`${where}: raw HTML is not allowed in the article body`);
    for (const href of markdownHrefs(topic.bodyMarkdown)) {
      if (!isSafeHref(href)) errors.push(`${where}: unsafe link ${href}`);
    }
    for (const section of REQUIRED_SECTIONS[locale]) {
      if (!hasSection(topic.bodyMarkdown, section)) errors.push(`${where}: missing section '## ${section}'`);
    }
    const urls = JSON.stringify(topic.sources.map((s) => s.url).sort());
    if (referenceUrls === null) referenceUrls = urls;
    else if (urls !== referenceUrls) errors.push(`${where}: sources differ from other locales`);
  }
  return errors;
}
