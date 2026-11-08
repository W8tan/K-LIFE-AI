import { describe, expect, it } from "vitest";
import { TOPIC_ICONS } from "@/lib/content/icons";
import { TOPIC_SLUGS } from "@/lib/content/topics";

describe("topic icons", () => {
  it("every topic has an icon", () => {
    for (const slug of TOPIC_SLUGS) expect(TOPIC_ICONS[slug], slug).toBeDefined();
  });

  it("icons are distinct", () => {
    expect(new Set(TOPIC_SLUGS.map((slug) => TOPIC_ICONS[slug])).size).toBe(TOPIC_SLUGS.length);
  });
});
