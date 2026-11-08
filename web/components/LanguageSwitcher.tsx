"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { locales } from "@/i18n/routing";

const LABELS: Record<(typeof locales)[number], string> = { ru: "Русский", ko: "한국어", en: "English" };
const SHORT: Record<(typeof locales)[number], string> = { ru: "RU", ko: "한", en: "EN" };

/** Переключатель языка; compact — короткие подписи для шапки «телефона». */
export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const t = useTranslations("nav");
  const current = useLocale();
  const pathname = usePathname();
  return (
    <nav aria-label={t("language")} className={`flex ${compact ? "gap-0.5 rounded-full bg-tint p-0.5 text-[0.75rem]" : "gap-1 text-sm"}`}>
      {locales.map((locale) => (
        <Link
          key={locale}
          href={pathname}
          locale={locale}
          aria-label={LABELS[locale]}
          aria-current={locale === current ? "true" : undefined}
          className={`rounded-full font-medium transition-colors ${compact ? "px-2.5 py-1" : "px-3.5 py-1.5"} ${
            locale === current ? "bg-brand text-white" : "text-muted hover:bg-tint hover:text-brand"
          }`}
        >
          {compact ? SHORT[locale] : LABELS[locale]}
        </Link>
      ))}
    </nav>
  );
}
