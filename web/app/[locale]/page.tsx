import { getTranslations, setRequestLocale } from "next-intl/server";
import { Chat } from "@/components/Chat";
import { TopicGrid } from "@/components/TopicGrid";
import { isLocale, defaultLocale } from "@/i18n/routing";
import { loadTopics } from "@/lib/content/load";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;
  setRequestLocale(locale);
  const t = await getTranslations("app");
  const tTopics = await getTranslations("topics");
  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-black/70 dark:text-white/70">{t("tagline")}</p>
      </section>
      <Chat />
      <section>
        <h2 className="mb-4 text-xl font-semibold">{tTopics("heading")}</h2>
        <TopicGrid topics={loadTopics(locale)} />
      </section>
    </div>
  );
}
