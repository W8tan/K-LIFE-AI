import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Segmented } from "@/components/app/Segmented";
import { SectionHeader } from "@/components/app/SectionHeader";
import { PhotoTranslate } from "@/components/ai/PhotoTranslate";
import { VoiceTranslate } from "@/components/ai/VoiceTranslate";
import { Chat } from "@/components/Chat";
import { defaultLocale, isLocale } from "@/i18n/routing";
import { loadTopics } from "@/lib/content/load";

export default async function AiPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;
  setRequestLocale(locale);
  const t = await getTranslations();
  const topics = loadTopics(locale).map(({ slug, title }) => ({ slug, title }));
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
          { id: "photo", label: `📷 ${t("ai.photo")}`, content: <PhotoTranslate topics={topics} /> },
          { id: "voice", label: `🎙 ${t("ai.voice")}`, content: <VoiceTranslate /> },
        ]}
      />
    </>
  );
}
