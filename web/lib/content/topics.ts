import type { Locale } from "@/i18n/routing";

/** 8 тем справочника «работа и быт» (спецификация, раздел 4). Порядок — порядок показа. */
export const TOPIC_SLUGS = [
  "part-time-work",
  "labor-rights",
  "job-search",
  "alien-registration",
  "housing-rent",
  "bank-and-phone",
  "health-insurance",
  "emergency-help",
] as const;
export type TopicSlug = (typeof TOPIC_SLUGS)[number];

/** Официальные сайты — совпадает с профилем content в agents/orchestrator.json. Поддомены допустимы. */
export const OFFICIAL_DOMAINS = [
  "hikorea.go.kr",
  "immigration.go.kr",
  "moel.go.kr",
  "minimumwage.go.kr",
  "work.go.kr",
  "eps.go.kr",
  "studyinkorea.go.kr",
  "nhis.or.kr",
  "easylaw.go.kr",
  "law.go.kr",
  "gov.kr",
  "molit.go.kr",
  "fss.or.kr",
  "police.go.kr",
  "nfa.go.kr",
];

/** Обязательные разделы статьи (заголовки второго уровня) по языкам. */
export const REQUIRED_SECTIONS: Record<Locale, string[]> = {
  ru: ["Кратко", "Что нужно знать", "Что делать", "Куда обратиться"],
  ko: ["요약", "알아야 할 것", "해야 할 일", "문의처"],
  en: ["In short", "What to know", "What to do", "Where to get help"],
};

/** Включается, когда написаны все 8 тем (задача 9 плана): тогда тест требует полноты. */
export const CONTENT_COMPLETE = false;

export type TopicSource = { title: string; url: string };

export type Topic = {
  slug: string;
  locale: Locale;
  title: string;
  summary: string;
  category: "work" | "life";
  keywords: string[];
  checked: string;
  status: "draft" | "verified";
  sources: TopicSource[];
  bodyMarkdown: string;
};
