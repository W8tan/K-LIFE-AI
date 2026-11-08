import { ChevronRight } from "lucide-react";
import { TopicIcon } from "@/components/TopicIcon";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { loadTopic } from "@/lib/content/load";
import type { TopicSlug } from "@/lib/content/topics";

/** Статьи справочника раздела — карточки во всю ширину «телефона». */
export function TopicList({ slugs, locale }: { slugs: TopicSlug[]; locale: Locale }) {
  const topics = slugs.map((slug) => loadTopic(locale, slug)).filter((t) => t !== null);
  return (
    <ul className="space-y-2.5">
      {topics.map((topic) => (
        <li key={topic.slug}>
          <Link
            href={`/topics/${topic.slug}`}
            className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5 shadow-sm transition active:scale-[0.99]"
          >
            <TopicIcon slug={topic.slug} />
            <span className="min-w-0 flex-1">
              <span className="block font-bold leading-snug text-ink">{topic.title}</span>
              <span className="mt-0.5 line-clamp-2 block text-[0.8rem] leading-snug text-muted">{topic.summary}</span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-subtle" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
