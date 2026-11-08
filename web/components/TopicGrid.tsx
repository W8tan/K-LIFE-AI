import { getTranslations } from "next-intl/server";
import { TopicIcon } from "@/components/TopicIcon";
import { Link } from "@/i18n/navigation";
import type { Topic } from "@/lib/content/topics";

const CATEGORIES = ["work", "life"] as const;

export async function TopicGrid({ topics }: { topics: Topic[] }) {
  const t = await getTranslations("topics");
  if (topics.length === 0) {
    return <p className="text-muted">{t("empty")}</p>;
  }
  return (
    <div className="space-y-8">
      {CATEGORIES.map((category) => {
        const items = topics.filter((topic) => topic.category === category);
        if (items.length === 0) return null;
        return (
          <section key={category}>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-brand">{t(category)}</h3>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((topic) => (
                <li key={topic.slug}>
                  <Link
                    href={`/topics/${topic.slug}`}
                    className="flex h-full gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md"
                  >
                    <TopicIcon slug={topic.slug} />
                    <span>
                      <span className="block text-lg font-bold leading-snug text-ink">{topic.title}</span>
                      <span className="mt-1.5 block text-[0.9rem] leading-relaxed text-muted">{topic.summary}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
