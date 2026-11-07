import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { renderMarkdown } from "@/lib/content/load";
import type { Topic } from "@/lib/content/topics";

export async function ArticleView({ topic }: { topic: Topic }) {
  const t = await getTranslations("article");
  const verified = topic.status === "verified";
  return (
    <article>
      <Link href="/" className="text-sm text-teal-800 hover:underline dark:text-teal-200">
        {t("back")}
      </Link>
      <h1 className="mt-3 text-2xl font-semibold">{topic.title}</h1>
      <p className="mt-2 text-black/70 dark:text-white/70">{topic.summary}</p>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-black/60 dark:text-white/60">{t("checked", { date: topic.checked })}</span>
        <span
          className={`rounded-full px-2 py-0.5 text-xs ${
            verified
              ? "bg-teal-100 text-teal-900 dark:bg-teal-900 dark:text-teal-100"
              : "bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100"
          }`}
        >
          {t(verified ? "status.verified" : "status.draft")}
        </span>
      </p>

      {/* Содержимое статей — наше, из репозитория (web/content), а не от пользователей. */}
      <div className="article-body mt-6" dangerouslySetInnerHTML={{ __html: renderMarkdown(topic.bodyMarkdown) }} />

      <section className="mt-8 border-t border-black/10 pt-4 dark:border-white/15">
        <h2 className="text-lg font-semibold">{t("sources")}</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-6 text-sm">
          {topic.sources.map((source) => (
            <li key={source.url} className="break-words">
              <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-teal-800 underline dark:text-teal-200">
                {source.title}
              </a>
            </li>
          ))}
        </ol>
      </section>

      <p className="mt-6 rounded-lg bg-black/5 p-3 text-sm dark:bg-white/10">{t("disclaimer")}</p>
    </article>
  );
}
