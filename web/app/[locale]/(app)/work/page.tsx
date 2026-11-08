import { getTranslations, setRequestLocale } from "next-intl/server";
import { Segmented } from "@/components/app/Segmented";
import { SectionHeader } from "@/components/app/SectionHeader";
import { TopicList } from "@/components/app/TopicList";
import { isLocale, defaultLocale } from "@/i18n/routing";
import { ListingFeed } from "@/components/listings/ListingFeed";
import { TAB_TOPICS } from "@/lib/app/tabs";
import { loadListings } from "@/lib/listings/load";

export default async function WorkPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <SectionHeader title={t("sections.work")} demo />
      <Segmented
        segments={[
          { id: "jobs", label: t("seg.vacancies"), content: <ListingFeed kind="job" items={loadListings("job", locale)} /> },
          { id: "guide", label: t("seg.guide"), content: <TopicList slugs={TAB_TOPICS.work} locale={locale} /> },
        ]}
      />
    </>
  );
}
