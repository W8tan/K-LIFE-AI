import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CONTENT_DIR, loadTopic, loadTopics, renderMarkdown } from "@/lib/content/load";
import { CONTENT_COMPLETE, OFFICIAL_DOMAINS, TOPIC_SLUGS, type Topic } from "@/lib/content/topics";
import { isOfficialUrl, validateTopicSet } from "@/lib/content/validate";
import { locales, type Locale } from "@/i18n/routing";

const FIXTURES = path.join(__dirname, "fixtures", "content");

function sampleSet(): Record<Locale, Topic> {
  const set = {} as Record<Locale, Topic>;
  for (const locale of locales) {
    const topic = loadTopic(locale, "sample-topic", FIXTURES);
    if (!topic) throw new Error(`fixture missing: ${locale}`);
    set[locale] = topic;
  }
  return set;
}

describe("loading articles", () => {
  it("parses frontmatter and body", () => {
    const topic = loadTopic("ru", "sample-topic", FIXTURES)!;
    expect(topic.title).toBe("Пример темы");
    expect(topic.category).toBe("life");
    expect(topic.keywords).toEqual(["пример", "аренда"]);
    expect(topic.checked).toBe("2026-11-08"); // строка, а не Date из YAML
    expect(topic.sources).toHaveLength(2);
    expect(topic.bodyMarkdown).toContain("## Что делать");
  });

  it("returns null for a missing topic or locale", () => {
    expect(loadTopic("ru", "no-such-topic", FIXTURES)).toBeNull();
  });

  it("loads only topics from TOPIC_SLUGS, in their order", () => {
    // sample-topic не входит в TOPIC_SLUGS — loadTopics его не показывает
    expect(loadTopics("ru", FIXTURES)).toEqual([]);
  });

  it("renders markdown to html", () => {
    expect(renderMarkdown("## Заголовок\n\n- пункт")).toContain("<h2");
  });

  it("links [n] references to existing sources", () => {
    const html = renderMarkdown("Правило [2]. Ещё [7].", 5);
    expect(html).toContain('href="#source-2"');
    expect(html).not.toContain('href="#source-7"'); // источника 7 нет
    expect(html).toContain("[7]");
  });

  it("links a reference in a list item exactly once", () => {
    const html = renderMarkdown("- пункт [1].\n- ещё **важно [2]**", 3);
    expect(html.match(/href="#source-1"/g)).toHaveLength(1);
    expect(html.match(/href="#source-2"/g)).toHaveLength(1);
    expect(html).not.toMatch(/<a[^>]*>\s*<a/);
  });

  it("does not link references inside code in a list item", () => {
    expect(renderMarkdown("- код `[2]` тут", 3)).not.toContain("#source-2");
  });

  it("does not link references inside code or without sources", () => {
    expect(renderMarkdown("Код `[1]` и текст [1]", 3)).toMatch(/<code>\[1\]<\/code>/);
    expect(renderMarkdown("Код `[1]`", 3)).not.toContain("#source-1");
    expect(renderMarkdown("Текст [1]")).not.toContain("#source-1");
  });

  it("drops raw HTML and unsafe link schemes when rendering (defence even without tests)", () => {
    const html = renderMarkdown(
      '<script>alert(1)</script>\n\nтекст <img src=x onerror="x()"> [a](javascript:alert(1)) ![i](data:text/html,x) [ok](https://www.hikorea.go.kr/)',
    );
    expect(html).not.toContain("<script");
    expect(html).not.toContain("onerror");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("data:text/html");
    expect(html).toContain('href="https://www.hikorea.go.kr/"');
  });
});

describe("validating articles", () => {
  it("accepts a valid set", () => {
    expect(validateTopicSet("sample-topic", sampleSet())).toEqual([]);
  });

  it("reports a missing locale", () => {
    const partial: Partial<Record<Locale, Topic>> = sampleSet();
    delete partial.en;
    expect(validateTopicSet("sample-topic", partial).join()).toContain("missing locale en");
  });

  it("reports different sources between locales", () => {
    const set = sampleSet();
    set.en = { ...set.en, sources: [set.en.sources[0]] };
    expect(validateTopicSet("sample-topic", set).join()).toContain("sources differ");
  });

  it("reports a non-official source", () => {
    const set = sampleSet();
    for (const locale of locales) {
      set[locale] = { ...set[locale], sources: [...set[locale].sources, { title: "x", url: "https://example.com/x" }] };
    }
    expect(validateTopicSet("sample-topic", set).join()).toContain("not official");
  });

  it("checks official domains including www and subdomains", () => {
    expect(isOfficialUrl("https://www.hikorea.go.kr/info")).toBe(true);
    expect(isOfficialUrl("https://hikorea.go.kr")).toBe(true);
    expect(isOfficialUrl("https://evil-hikorea.go.kr.example.com")).toBe(false);
    expect(isOfficialUrl("http://www.hikorea.go.kr")).toBe(false); // только https
    expect(isOfficialUrl("not a url")).toBe(false);
  });

  it("reports a bad checked date and empty keywords", () => {
    const set = sampleSet();
    set.ru = { ...set.ru, checked: "8 ноября", keywords: [] };
    const errors = validateTopicSet("sample-topic", set).join();
    expect(errors).toContain("checked");
    expect(errors).toContain("keywords");
  });

  it("reports a missing required section", () => {
    const set = sampleSet();
    set.ru = { ...set.ru, bodyMarkdown: set.ru.bodyMarkdown.replace("## Что делать", "## Иное") };
    expect(validateTopicSet("sample-topic", set).join()).toContain("section");
  });

  it("rejects raw HTML in the article body (it is rendered as HTML)", () => {
    const set = sampleSet();
    set.ru = { ...set.ru, bodyMarkdown: set.ru.bodyMarkdown + '\n\n<script>alert(1)</script>\n<img src=x onerror="x()">' };
    expect(validateTopicSet("sample-topic", set).join()).toContain("raw HTML");
    set.ru = { ...set.ru, bodyMarkdown: "## Кратко\n\nСумма < 100 000 вон и a < b — не HTML." };
    expect(validateTopicSet("sample-topic", set).join()).not.toContain("raw HTML");
  });

  it("rejects links with unsafe schemes in the article body", () => {
    const set = sampleSet();
    set.ru = { ...set.ru, bodyMarkdown: set.ru.bodyMarkdown + "\n\n[нажми](javascript:alert(1)) ![i](data:text/html,x)" };
    const errors = validateTopicSet("sample-topic", set).join();
    expect(errors).toContain("unsafe link");
    expect(errors).toContain("javascript:");
  });

  it("allows https, mailto, tel and relative links", () => {
    const set = sampleSet();
    set.ru = {
      ...set.ru,
      bodyMarkdown: set.ru.bodyMarkdown + "\n\n[a](https://www.hikorea.go.kr/) [b](mailto:x@y.kr) [c](tel:1345) [d](/ru/topics/x) [e](#top)",
    };
    expect(validateTopicSet("sample-topic", set).join()).not.toContain("unsafe link");
  });

  it("reports slug or locale mismatch in frontmatter", () => {
    const set = sampleSet();
    set.ko = { ...set.ko, locale: "en" as Locale };
    expect(validateTopicSet("sample-topic", set).join()).toContain("locale");
  });
});

describe("real guide content", () => {
  it("has 15 official domains matching the content profile", () => {
    expect(OFFICIAL_DOMAINS).toHaveLength(15);
  });

  for (const slug of TOPIC_SLUGS) {
    const dir = path.join(CONTENT_DIR, "topics", slug);
    it.runIf(existsSync(dir))(`topic ${slug} is valid`, () => {
      const set: Partial<Record<Locale, Topic>> = {};
      for (const locale of locales) {
        const topic = loadTopic(locale, slug);
        if (topic) set[locale] = topic;
      }
      expect(validateTopicSet(slug, set)).toEqual([]);
    });
  }

  it.runIf(CONTENT_COMPLETE)("all 8 topics present in 3 locales", () => {
    for (const locale of locales) expect(loadTopics(locale)).toHaveLength(TOPIC_SLUGS.length);
  });
});
