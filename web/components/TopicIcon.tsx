import { BookOpen } from "lucide-react";
import { TOPIC_ICONS } from "@/lib/content/icons";
import type { TopicSlug } from "@/lib/content/topics";

const SIZES = {
  sm: { box: "h-7 w-7", icon: 16 },
  md: { box: "h-11 w-11", icon: 22 },
  lg: { box: "h-14 w-14", icon: 28 },
} as const;

/** Иконка темы в голубом кружке — тот же приём, что на слайдах презентации. */
export function TopicIcon({ slug, size = "md" }: { slug: string; size?: keyof typeof SIZES }) {
  const Icon = TOPIC_ICONS[slug as TopicSlug] ?? BookOpen;
  const s = SIZES[size];
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-tint-strong text-brand ${s.box}`} aria-hidden>
      <Icon size={s.icon} strokeWidth={2} />
    </span>
  );
}
