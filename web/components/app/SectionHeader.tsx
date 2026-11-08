import { getTranslations } from "next-intl/server";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

/** Шапка раздела внутри «телефона»: заголовок, переключатель языка, метка демо. */
export async function SectionHeader({ title, demo = false }: { title: string; demo?: boolean }) {
  const t = await getTranslations("shell");
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-white/90 px-4 pb-2.5 pt-3 backdrop-blur">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-ink">{title}</h1>
        <LanguageSwitcher compact />
      </div>
      {demo && (
        <span className="mt-1.5 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[0.7rem] font-medium text-amber-900">
          {t("demoBadge")}
        </span>
      )}
    </header>
  );
}
