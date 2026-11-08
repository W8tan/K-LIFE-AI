"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { TABS, tabForTopic } from "@/lib/app/tabs";

/** Нижняя панель по эскизу владельца: 4 цветные кнопки и круг AI поверх (вариант B). */
export function BottomBar() {
  const t = useTranslations();
  const pathname = usePathname();
  const aiActive = pathname === "/ai" || pathname === "/";
  const [left, right] = [TABS.slice(0, 2), TABS.slice(2)];

  const tile = (tab: (typeof TABS)[number]) => {
    // Открыта статья — подсвечиваем вкладку, к которой она относится.
    const topic = pathname.startsWith("/topics/") ? pathname.split("/")[2] : null;
    const active = pathname.startsWith(tab.href) || (topic !== null && tabForTopic(topic) === tab.href);
    const Icon = tab.icon;
    return (
      <Link
        key={tab.id}
        href={tab.href}
        aria-current={active ? "page" : undefined}
        style={{ backgroundColor: tab.bg, color: tab.fg }}
        className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-2 text-[0.72rem] font-bold transition active:scale-95 ${
          active ? "ring-[2.5px] ring-current" : "opacity-90 hover:opacity-100"
        }`}
      >
        <Icon size={20} strokeWidth={2.2} aria-hidden />
        {t(tab.labelKey)}
      </Link>
    );
  };

  return (
    <nav className="relative shrink-0 border-t border-line bg-white px-2 pb-2 pt-2" aria-label="K-Life AI">
      <div className="grid grid-cols-[1fr_1fr_64px_1fr_1fr] gap-1.5">
        {left.map(tile)}
        <span aria-hidden />
        {right.map(tile)}
      </div>
      <Link
        href="/ai"
        aria-label={t("tabs.ai")}
        aria-current={aiActive ? "page" : undefined}
        className={`absolute left-1/2 top-0 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-brand to-accent text-lg font-extrabold text-white shadow-lg shadow-brand/40 transition active:scale-95 ${
          aiActive ? "ring-4 ring-tint-strong" : ""
        }`}
      >
        AI
      </Link>
    </nav>
  );
}
