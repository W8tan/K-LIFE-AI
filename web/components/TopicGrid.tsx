import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Topic } from "@/lib/content/topics";

const CATEGORIES = ["work", "life"] as const;

export async function TopicGrid({ topics }: { topics: Topic[] }) {
  const t = await getTranslations("topics");
  if (topics.length === 0) {
    return <p className="text-black/60 dark:text-white/60">{t("empty")}</p>;
  }
  return (
    <div className="space-y-6">
      {CATEGORIES.map((category) => {
        const items = topics.filter((topic) => topic.category === category);
        if (items.length === 0) return null;
        return (
          <section key={category}>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-teal-800 dark:text-teal-200">
              {t(category)}
            </h3>
            <ul className="grid gap-3 sm:grid-cols-2">
              {items.map((topic) => (
                <li key={topic.slug}>
                  <Link
                    href={`/topics/${topic.slug}`}
                    className="block h-full rounded-xl border border-black/10 p-4 transition hover:border-teal-600 hover:shadow-sm dark:border-white/15"
                  >
                    <span className="font-medium">{topic.title}</span>
                    <span className="mt-1 block text-sm text-black/60 dark:text-white/60">{topic.summary}</span>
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
