import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ArticleView } from "@/components/ArticleView";
import { isLocale, locales } from "@/i18n/routing";
import { loadTopic } from "@/lib/content/load";
import { TOPIC_SLUGS } from "@/lib/content/topics";

// Только существующие статьи; остальные пути — 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.flatMap((locale) =>
    TOPIC_SLUGS.filter((slug) => loadTopic(locale, slug) !== null).map((slug) => ({ locale, slug })),
  );
}

export async function generateMetadata({ params }: PageProps<"/[locale]/topics/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const topic = isLocale(locale) ? loadTopic(locale, slug) : null;
  return topic ? { title: `${topic.title} — K-Life AI`, description: topic.summary } : {};
}

export default async function TopicPage({ params }: PageProps<"/[locale]/topics/[slug]">) {
  const { locale, slug } = await params;
  if (!isLocale(locale) || !(TOPIC_SLUGS as readonly string[]).includes(slug)) notFound();
  setRequestLocale(locale);
  const topic = loadTopic(locale, slug);
  if (!topic) notFound();
  return <ArticleView topic={topic} />;
}
