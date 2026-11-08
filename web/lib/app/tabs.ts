import { Briefcase, House, KeyRound, Recycle, type LucideIcon } from "lucide-react";
import type { TopicSlug } from "@/lib/content/topics";

export type TabId = "work" | "life" | "rent" | "used";

export type Tab = { id: TabId; href: string; icon: LucideIcon; bg: string; fg: string; labelKey: string };

/** Нижняя панель по эскизу владельца (вариант B — цветные кнопки-плитки). Порядок слева направо. */
export const TABS: Tab[] = [
  { id: "work", href: "/work", icon: Briefcase, bg: "#DBEAFE", fg: "#1D4ED8", labelKey: "tabs.work" },
  { id: "life", href: "/life", icon: House, bg: "#DCFCE7", fg: "#15803D", labelKey: "tabs.life" },
  { id: "rent", href: "/rent", icon: KeyRound, bg: "#FEF3C7", fg: "#B45309", labelKey: "tabs.rent" },
  { id: "used", href: "/used", icon: Recycle, bg: "#FCE7F3", fg: "#BE185D", labelKey: "tabs.used" },
];

/** Темы справочника по вкладкам; emergency-help — отдельная карточка в «Быте». */
export const TAB_TOPICS: Record<"work" | "life" | "rent", TopicSlug[]> = {
  work: ["part-time-work", "labor-rights", "job-search"],
  life: ["alien-registration", "bank-and-phone", "health-insurance"],
  rent: ["housing-rent"],
};

/** Старый адрес главной (/ru, /ru?q=…) → раздел AI с тем же вопросом. */
export function aiRedirectTarget(locale: string, q: string | null | undefined): string {
  const question = q?.trim();
  return question ? `/${locale}/ai?${new URLSearchParams({ q: question }).toString()}` : `/${locale}/ai`;
}

/** Вкладка, к которой относится статья (для кнопки «назад»); экстренная помощь — «Быт». */
export function tabForTopic(slug: string): string {
  const entry = Object.entries(TAB_TOPICS).find(([, slugs]) => (slugs as string[]).includes(slug));
  return `/${entry ? entry[0] : "life"}`;
}
