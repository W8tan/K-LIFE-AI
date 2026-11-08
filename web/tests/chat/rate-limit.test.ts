import { describe, expect, it } from "vitest";
import { clientKey, createRateLimiter } from "@/lib/chat/rate-limit";

describe("createRateLimiter", () => {
  it("allows 10 requests per minute per key, then blocks", () => {
    let now = 1_000_000;
    const limiter = createRateLimiter(10, 60_000, () => now);
    for (let i = 0; i < 10; i++) expect(limiter.check("a")).toBe(true);
    expect(limiter.check("a")).toBe(false);
    expect(limiter.check("b")).toBe(true); // ключи независимы
    now += 60_000;
    expect(limiter.check("a")).toBe(true);
  });

  it("uses a sliding window", () => {
    let now = 0;
    const limiter = createRateLimiter(2, 60_000, () => now);
    limiter.check("a"); // t=0
    now = 30_000;
    limiter.check("a"); // t=30s
    now = 59_999;
    expect(limiter.check("a")).toBe(false);
    now = 60_000; // первый запрос вышел из окна
    expect(limiter.check("a")).toBe(true);
  });
});

describe("rate limiter memory", () => {
  it("forgets addresses that have been quiet for a whole window", () => {
    let now = 0;
    const limiter = createRateLimiter(10, 60_000, () => now);
    for (let i = 0; i < 1000; i++) limiter.check(`ip-${i}`);
    expect(limiter.size()).toBe(1000);
    now = 120_000;
    limiter.check("new-visitor");
    expect(limiter.size()).toBe(1);
  });

  it("keeps addresses that are still within the window", () => {
    let now = 0;
    const limiter = createRateLimiter(10, 60_000, () => now);
    limiter.check("old");
    now = 50_000;
    limiter.check("recent");
    now = 70_000;
    limiter.check("another");
    expect(limiter.size()).toBe(2); // "old" ушёл, "recent" ещё в окне
  });
});

describe("clientKey", () => {
  it("falls back to 'local' without IP headers", () => {
    expect(clientKey(new Headers())).toBe("local");
  });

  it("takes the first address from x-forwarded-for, then x-real-ip", () => {
    expect(clientKey(new Headers({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" }))).toBe("1.2.3.4");
    expect(clientKey(new Headers({ "x-real-ip": "9.9.9.9" }))).toBe("9.9.9.9");
  });
});
