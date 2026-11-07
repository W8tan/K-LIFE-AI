import type { Locale } from "@/i18n/routing";
import type { Topic } from "@/lib/content/topics";

export function makeTopic(slug: string, overrides: Partial<Topic> = {}): Topic {
  return {
    slug,
    locale: "ru",
    title: `Тема ${slug}`,
    summary: `Кратко о ${slug}`,
    category: "life",
    keywords: [],
    checked: "2026-11-08",
    status: "draft",
    sources: [{ title: "Hi Korea", url: "https://www.hikorea.go.kr/" }],
    bodyMarkdown: `## Кратко\n\nТекст статьи ${slug}.`,
    ...overrides,
  };
}

/** Небольшой справочник для тестов чата. */
export function sampleTopics(locale: Locale = "ru"): Topic[] {
  const kw: Record<Locale, Record<string, string[]>> = {
    ru: {
      "housing-rent": ["аренда", "жильё", "залог", "депозит", "월세", "전세"],
      "part-time-work": ["подработ", "подрабатывать", "d-2", "d-4", "알바", "아르바이트"],
      "health-insurance": ["страховк", "nhis", "больниц"],
    },
    ko: {
      "housing-rent": ["월세", "전세", "보증금", "집"],
      "part-time-work": ["알바", "아르바이트", "시간제", "d-2"],
      "health-insurance": ["건강보험", "병원"],
    },
    en: {
      "housing-rent": ["rent", "deposit", "housing", "월세", "전세"],
      "part-time-work": ["part-time", "d-2", "d-4", "work permit"],
      "health-insurance": ["insurance", "nhis", "hospital"],
    },
  };
  return Object.entries(kw[locale]).map(([slug, keywords]) =>
    makeTopic(slug, { locale, keywords, title: `${locale}:${slug}` }),
  );
}
