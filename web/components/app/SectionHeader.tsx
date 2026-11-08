import { getTranslations } from "next-intl/server";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { HEADER_HEIGHT } from "@/lib/app/layout";

/** Шапка раздела внутри «телефона»: заголовок и переключатель языка; метка демо — под ней. */
export async function SectionHeader({ title, demo = false }: { title: string; demo?: boolean }) {
  const t = await getTranslations("shell");
  return (
    <>
      <header className={`sticky top-0 z-10 flex ${HEADER_HEIGHT} items-center justify-between gap-2 border-b border-line bg-white/90 px-4 backdrop-blur`}>
        <h1 className="truncate text-xl font-bold text-ink">{title}</h1>
        <LanguageSwitcher compact />
      </header>
      {demo && (
        <p className="px-4 pt-2">
          <span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[0.7rem] font-medium text-amber-900">{t("demoBadge")}</span>
        </p>
      )}
    </>
  );
}
