import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { SectionHeader } from "@/components/app/SectionHeader";
import { Chat } from "@/components/Chat";

export default async function AiPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("sections");
  return (
    <>
      <SectionHeader title={t("ai")} />
      <div className="p-3">
        {/* Чат читает ?q= из адреса — для статической страницы нужна граница Suspense */}
        <Suspense fallback={null}>
          <Chat />
        </Suspense>
      </div>
    </>
  );
}
