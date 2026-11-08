import { getTranslations, setRequestLocale } from "next-intl/server";
import { SectionHeader } from "@/components/app/SectionHeader";
import { ListingFeed } from "@/components/listings/ListingFeed";
import { isLocale, defaultLocale } from "@/i18n/routing";
import { loadListings } from "@/lib/listings/load";

export default async function UsedPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;
  setRequestLocale(locale);
  const t = await getTranslations("sections");
  return (
    <>
      <SectionHeader title={t("used")} demo />
      <div className="px-3 pb-6 pt-3">
        <ListingFeed kind="used" items={loadListings("used", locale)} />
      </div>
    </>
  );
}
