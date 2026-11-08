import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import ko from "@/messages/ko.json";
import ru from "@/messages/ru.json";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") out[path] = value;
    else Object.assign(out, flatten(value, path));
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
