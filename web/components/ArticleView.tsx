import { ArrowLeft, CalendarCheck, ExternalLink, MessageCircleQuestion } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { TopicIcon } from "@/components/TopicIcon";
import { Link } from "@/i18n/navigation";
import { tabForTopic } from "@/lib/app/tabs";
import { renderMarkdown } from "@/lib/content/load";
import type { Topic } from "@/lib/content/topics";

/** Делит текст статьи: первый раздел («Кратко») — отдельно, чтобы выделить его на показе. */
function splitFirstSection(markdown: string): [string, string] {
  const second = markdown.indexOf("\n## ", markdown.indexOf("## ") + 3);
  return second === -1 ? [markdown, ""] : [markdown.slice(0, second), markdown.slice(second + 1)];
}

function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export async function ArticleView({ topic }: { topic: Topic }) {
  const t = await getTranslations("article");
  const verified = topic.status === "verified";
  const count = topic.sources.length;
  const [first, rest] = splitFirstSection(topic.bodyMarkdown);
  const askHref = { pathname: "/ai", query: { q: t("askQuestion", { title: topic.title }) } };

  return (
    <article className="px-4 pb-8 pt-4">
      <div className="flex items-center justify-between gap-2">
        <Link href={tabForTopic(topic.slug)} className="inline-flex items-center gap-1.5 text-[0.9rem] font-medium text-brand hover:underline">
          <ArrowLeft size={16} aria-hidden />
          {t("back").replace(/^←\s*/, "")}
        </Link>
        <LanguageSwitcher compact />
      </div>

      <header className="mt-4 flex gap-3.5">
        <TopicIcon slug={topic.slug} size="lg" />
        <div>
          <h1 className="text-2xl font-bold leading-tight text-ink">{topic.title}</h1>
          <p className="mt-1.5 text-muted">{topic.summary}</p>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-[0.8rem]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-medium text-muted ring-1 ring-line">
              <CalendarCheck size={14} aria-hidden />
              {t("checked", { date: topic.checked })}
            </span>
            <span
              className={`rounded-full px-3 py-1 font-medium ${verified ? "bg-tint-strong text-brand-dark" : "bg-amber-100 text-amber-900"}`}
            >
              {t(verified ? "status.verified" : "status.draft")}
            </span>
          </p>
        </div>
      </header>

      {/* Содержимое статей — из репозитория (web/content); рендер безопасный: без сырого HTML и опасных ссылок. */}
      <div
        className="article-body mt-6 rounded-2xl bg-tint px-4 py-1 ring-1 ring-tint-strong"
        dangerouslySetInnerHTML={{ __html: renderMarkdown(first, count) }}
      />
      {rest && (
        <div className="article-body mt-2 max-w-[70ch] px-1" dangerouslySetInnerHTML={{ __html: renderMarkdown(rest, count) }} />
      )}

      <section className="mt-10">
        <h2 className="text-xl font-bold text-ink">{t("sources")}</h2>
        <ol className="mt-3 space-y-2">
          {topic.sources.map((source, i) => (
            <li key={source.url} id={`source-${i + 1}`} className="scroll-mt-24">
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-3 transition hover:border-brand/40 target:ring-2"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-tint-strong text-[0.8rem] font-bold text-brand">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-medium text-ink">{source.title}</span>
                  <span className="block text-[0.8rem] text-subtle">{domainOf(source.url)}</span>
                </span>
                <ExternalLink size={16} className="shrink-0 text-subtle" aria-hidden />
              </a>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-line bg-white p-4">
        <p className="text-[0.85rem] text-muted">{t("disclaimer")}</p>
        <Link
          href={askHref}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 font-medium text-white transition hover:bg-brand-dark"
        >
          <MessageCircleQuestion size={18} aria-hidden />
          {t("askAi")}
        </Link>
      </div>
    </article>
  );
}
