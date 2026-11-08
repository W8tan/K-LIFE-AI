import { getTranslations, setRequestLocale } from "next-intl/server";
import { EmergencyCard } from "@/components/app/EmergencyCard";
import { SectionHeader } from "@/components/app/SectionHeader";
import { TopicList } from "@/components/app/TopicList";
import { isLocale, defaultLocale } from "@/i18n/routing";
import { TAB_TOPICS } from "@/lib/app/tabs";

export default async function LifePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;
  setRequestLocale(locale);
  const t = await getTranslations("sections");
  return (
    <>
      <SectionHeader title={t("life")} />
      <div className="space-y-4 p-3 pb-6">
        <TopicList slugs={TAB_TOPICS.life} locale={locale} />
        <EmergencyCard />
      </div>
    </>
  );
}
