import { getTranslations, setRequestLocale } from "next-intl/server";
import { SectionHeader } from "@/components/app/SectionHeader";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("sections");
  return <SectionHeader title={t("life")} />;
}
