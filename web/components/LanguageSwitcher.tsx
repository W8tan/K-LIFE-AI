"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { locales } from "@/i18n/routing";

const LABELS: Record<(typeof locales)[number], string> = { ru: "Русский", ko: "한국어", en: "English" };

export function LanguageSwitcher() {
  const t = useTranslations("nav");
  const current = useLocale();
  const pathname = usePathname();
  return (
    <nav aria-label={t("language")} className="flex gap-1 text-sm">
      {locales.map((locale) => (
        <Link
          key={locale}
          href={pathname}
          locale={locale}
          aria-current={locale === current ? "true" : undefined}
          className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${
            locale === current ? "bg-brand text-white" : "text-muted hover:bg-tint hover:text-brand"
          }`}
        >
          {LABELS[locale]}
        </Link>
      ))}
    </nav>
  );
}
