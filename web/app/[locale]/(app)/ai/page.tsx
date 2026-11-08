import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Segmented } from "@/components/app/Segmented";
import { SectionHeader } from "@/components/app/SectionHeader";
import { Chat } from "@/components/Chat";

export default async function AiPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <SectionHeader title={t("sections.ai")} />
      <Segmented
        segments={[
          {
            id: "chat",
            label: `💬 ${t("ai.chat")}`,
            // Чат читает ?q= из адреса — для статической страницы нужна граница Suspense
            content: (
              <Suspense fallback={null}>
                <Chat />
              </Suspense>
            ),
          },
          { id: "photo", label: `📷 ${t("ai.photo")}`, content: <p className="py-8 text-center text-muted">{t("ai.soon")}</p> },
          { id: "voice", label: `🎙 ${t("ai.voice")}`, content: <p className="py-8 text-center text-muted">{t("ai.soon")}</p> },
        ]}
      />
    </>
  );
}
