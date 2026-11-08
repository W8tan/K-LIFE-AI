import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import ko from "@/messages/ko.json";
import ru from "@/messages/ru.json";

type Tree = { [key: string]: string | string[] | Tree };

function flatten(tree: Tree, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") out[path] = value;
    else Object.assign(out, flatten(value as Tree, path));
  }
  return out;
}

const locales = { ru: flatten(ru), ko: flatten(ko), en: flatten(en) };

const REQUIRED_KEYS = [
  "app.title", "app.tagline", "nav.language", "topics.heading", "topics.work", "topics.life",
  "topics.empty", "article.sources", "article.checked", "article.disclaimer", "article.status.draft",
  "article.status.verified", "chat.placeholder", "chat.send", "chat.typing", "chat.privacy",
  "chat.demoBadge", "chat.errors.empty", "chat.errors.tooLong", "chat.errors.rateLimit",
  "chat.errors.generic", "chat.sourcesLabel", "chat.fallback.found", "chat.fallback.none",
  "notFound.title", "notFound.text", "notFound.back",
  "hero.title", "hero.subtitle", "hero.facts.languages", "hero.facts.topics", "hero.facts.sources",
  "footer.disclaimer", "footer.poweredBy", "chat.stages.search", "chat.stages.read", "chat.stages.write",
  "chat.reset", "article.askAi", "article.askQuestion",
  "tabs.work", "tabs.life", "tabs.rent", "tabs.used", "tabs.ai", "shell.tryOnPhone", "shell.demoBadge",
  "sections.ai", "sections.work", "sections.life", "sections.rent", "sections.used",
  "seg.vacancies", "seg.guide", "seg.listings", "seg.howToRent", "emergency.title", "emergency.police",
  "emergency.fire", "emergency.help", "emergency.more", "ai.chat", "ai.photo", "ai.voice",
  "photo.take", "photo.choose", "photo.privacy", "photo.actions", "photo.errors.unparsable", "photo.errors.unavailable",
  "voice.tap", "voice.listening", "voice.swap", "voice.unsupported", "voice.errors.noMic", "voice.lang.ko", "listings.typeLabel", "listings.conditionLabel",
];

describe("interface messages", () => {
  it("all locales have identical message keys", () => {
    const keys = Object.keys(locales.ru).sort();
    expect(Object.keys(locales.ko).sort()).toEqual(keys);
    expect(Object.keys(locales.en).sort()).toEqual(keys);
  });

  it("contain every key the app uses", () => {
    for (const key of REQUIRED_KEYS) expect(Object.keys(locales.ru)).toContain(key);
  });

  it("no empty strings", () => {
    for (const messages of Object.values(locales)) {
      for (const [key, value] of Object.entries(messages)) expect(value.trim(), key).not.toBe("");
    }
  });

  it("placeholders match across locales", () => {
    expect(locales.ru["article.checked"]).toContain("{date}");
    expect(locales.ko["article.checked"]).toContain("{date}");
    expect(locales.en["article.checked"]).toContain("{date}");
    for (const messages of Object.values(locales)) {
      expect(messages["chat.fallback.found"]).toContain("{topics}");
      expect(messages["chat.fallback.none"]).toContain("1345");
    }
  });
});

describe("demo messages", () => {
  const raw = { ru, ko, en } as Record<string, { chat?: { examples?: unknown } }>;

  it("has 4 example questions per locale", () => {
    for (const [locale, messages] of Object.entries(raw)) {
      const examples = messages.chat?.examples;
      expect(Array.isArray(examples), locale).toBe(true);
      expect((examples as string[]).length, locale).toBe(4);
      for (const q of examples as string[]) {
        expect(q.trim().length, locale).toBeGreaterThan(0);
        expect(q.length, locale).toBeLessThanOrEqual(1000);
      }
    }
  });

  it("article.askQuestion has a {title} placeholder", () => {
    for (const messages of Object.values(locales)) expect(messages["article.askQuestion"]).toContain("{title}");
  });
});
