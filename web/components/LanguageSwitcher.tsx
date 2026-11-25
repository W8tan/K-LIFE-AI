"use client";

import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Suspense } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { locales } from "@/i18n/routing";
import { queryFromSearch } from "@/lib/app/locale-href";

const LABELS: Record<(typeof locales)[number], string> = { ru: "Русский", ko: "한국어", en: "English" };
const SHORT: Record<(typeof locales)[number], string> = { ru: "RU", ko: "한", en: "EN" };

type Props = { compact?: boolean };

/** Переключатель языка; compact — короткие подписи для шапки «телефона».
 *  Параметры адреса (подставленный вопрос ?q=) при смене языка сохраняются. */
export function LanguageSwitcher(props: Props) {
  // useSearchParams на статических страницах требует Suspense; до загрузки — ссылки без параметров.
  return (
    <Suspense fallback={<Switcher {...props} query={{}} />}>
      <SwitcherWithQuery {...props} />
    </Suspense>
  );
}

function SwitcherWithQuery(props: Props) {
  const search = useSearchParams();
  return <Switcher {...props} query={queryFromSearch(search.toString())} />;
}

function Switcher({ compact = false, query }: Props & { query: Record<string, string> }) {
  const t = useTranslations("nav");
  const current = useLocale();
  const pathname = usePathname();
  return (
    <nav aria-label={t("language")} className={`flex ${compact ? "gap-0.5 rounded-full bg-tint p-0.5 text-[0.75rem]" : "gap-1 text-sm"}`}>
      {locales.map((locale) => (
        <Link
          key={locale}
          href={{ pathname, query }}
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
