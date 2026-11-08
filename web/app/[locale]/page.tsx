import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Chat } from "@/components/Chat";
import { Hero } from "@/components/Hero";
import { TopicGrid } from "@/components/TopicGrid";
import { isLocale, defaultLocale } from "@/i18n/routing";
import { loadTopics } from "@/lib/content/load";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;
  setRequestLocale(locale);
  const tTopics = await getTranslations("topics");
  return (
    <div className="space-y-14">
      {/* Первый экран: слева заголовок, справа чат — на 1366×768 видны без прокрутки */}
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.15fr] lg:gap-12">
        <Hero />
        {/* Чат читает ?q= из адреса — для статической страницы нужна граница Suspense */}
        <Suspense fallback={<div className="h-80 rounded-3xl border border-line bg-white shadow-xl shadow-brand/5" />}>
          <Chat />
        </Suspense>
      </div>
      <section>
        <h2 className="mb-6 text-2xl font-bold text-ink lg:text-3xl">{tTopics("heading")}</h2>
        <TopicGrid topics={loadTopics(locale)} />
      </section>
    </div>
  );
}
