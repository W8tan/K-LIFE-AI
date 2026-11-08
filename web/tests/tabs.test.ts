import { describe, expect, it } from "vitest";
import { aiRedirectTarget, TAB_TOPICS, TABS, tabForTopic } from "@/lib/app/tabs";
import { TOPIC_SLUGS } from "@/lib/content/topics";

describe("bottom bar tabs", () => {
  it("has four tabs in the sketch order with the agreed colours", () => {
    expect(TABS.map((t) => [t.id, t.bg, t.fg])).toEqual([
      ["work", "#DBEAFE", "#1D4ED8"],
      ["life", "#DCFCE7", "#15803D"],
      ["rent", "#FEF3C7", "#B45309"],
      ["used", "#FCE7F3", "#BE185D"],
    ]);
    expect(TABS.map((t) => t.href)).toEqual(["/work", "/life", "/rent", "/used"]);
  });

  it("puts every guide topic except emergency-help into exactly one tab", () => {
    const placed = Object.values(TAB_TOPICS).flat();
    for (const slug of TOPIC_SLUGS) {
      const count = placed.filter((s) => s === slug).length;
      expect(count, slug).toBe(slug === "emergency-help" ? 0 : 1);
    }
    expect(TAB_TOPICS.rent).toEqual(["housing-rent"]);
  });
});

describe("aiRedirectTarget", () => {
  it("sends the old home page to the AI section", () => {
    expect(aiRedirectTarget("ru", null)).toBe("/ru/ai");
    expect(aiRedirectTarget("ko", "   ")).toBe("/ko/ai");
  });

  it("keeps the question from the old ?q= link", () => {
    expect(aiRedirectTarget("ru", "Как ARC?")).toBe("/ru/ai?" + new URLSearchParams({ q: "Как ARC?" }).toString());
  });
});

describe("tabForTopic", () => {
  it("returns the tab an article belongs to", () => {
    expect(tabForTopic("labor-rights")).toBe("/work");
    expect(tabForTopic("housing-rent")).toBe("/rent");
    expect(tabForTopic("emergency-help")).toBe("/life");
  });
});
