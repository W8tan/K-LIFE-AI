import { describe, expect, it } from "vitest";
import { cacheKey, createAnswerCache } from "@/lib/chat/cache";
import type { ChatAnswer } from "@/lib/chat/types";

const answer = (text: string): ChatAnswer => ({ answer: text, sources: [], mode: "ai" });

describe("cacheKey", () => {
  it("ignores case, extra spaces and trailing punctuation", () => {
    expect(cacheKey("ru", "  Как   оформить ARC?  ")).toBe(cacheKey("ru", "как оформить arc"));
    expect(cacheKey("ko", "월세는 얼마예요?!")).toBe(cacheKey("ko", "월세는 얼마예요"));
  });

  it("separates languages and different questions", () => {
    expect(cacheKey("ru", "аренда")).not.toBe(cacheKey("en", "аренда"));
    expect(cacheKey("ru", "аренда")).not.toBe(cacheKey("ru", "аренда квартиры"));
  });
});

describe("createAnswerCache", () => {
  it("returns a stored answer", () => {
    const cache = createAnswerCache();
    cache.set("k", answer("a"));
    expect(cache.get("k")).toEqual(answer("a"));
    expect(cache.get("other")).toBeUndefined();
  });

  it("forgets answers after the time to live", () => {
    let now = 0;
    const cache = createAnswerCache({ ttlMs: 1000, now: () => now });
    cache.set("k", answer("a"));
    now = 999;
    expect(cache.get("k")).toBeDefined();
    now = 1000;
    expect(cache.get("k")).toBeUndefined();
  });

  it("keeps at most max entries, dropping the least recently used", () => {
    const cache = createAnswerCache({ max: 2 });
    cache.set("a", answer("a"));
    cache.set("b", answer("b"));
    cache.get("a"); // a — недавно использован
    cache.set("c", answer("c"));
    expect(cache.get("a")).toBeDefined();
    expect(cache.get("b")).toBeUndefined();
    expect(cache.get("c")).toBeDefined();
  });
});
