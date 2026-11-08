import { getTranslations, setRequestLocale } from "next-intl/server";
import { Segmented } from "@/components/app/Segmented";
import { SectionHeader } from "@/components/app/SectionHeader";
import { TopicList } from "@/components/app/TopicList";
import { isLocale, defaultLocale } from "@/i18n/routing";
import { ListingFeed } from "@/components/listings/ListingFeed";
import { TAB_TOPICS } from "@/lib/app/tabs";
import { loadListings } from "@/lib/listings/load";

export default async function RentPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <SectionHeader title={t("sections.rent")} demo />
      <Segmented
        segments={[
          { id: "listings", label: t("seg.listings"), content: <ListingFeed kind="rent" items={loadListings("rent", locale)} /> },
          { id: "guide", label: t("seg.howToRent"), content: <TopicList slugs={TAB_TOPICS.rent} locale={locale} /> },
        ]}
      />
    </>
  );
}
