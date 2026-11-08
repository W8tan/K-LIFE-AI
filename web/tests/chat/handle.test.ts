import { describe, expect, it, vi } from "vitest";
import { GeminiError, type GeminiCall } from "@/lib/chat/gemini";
import { handleChat, type ChatDeps } from "@/lib/chat/handle";
import { createAnswerCache } from "@/lib/chat/cache";
import { createRateLimiter } from "@/lib/chat/rate-limit";
import { sampleTopics } from "./helpers";

const body = { locale: "ru", message: "Сколько стоит аренда?", history: [] };

function deps(overrides: Partial<ChatDeps> = {}): ChatDeps {
  return {
    topics: (locale) => sampleTopics(locale),
    call: vi.fn<GeminiCall>(async () => "Обычно нужен залог [[housing-rent]]."),
    demoMode: false,
    limiter: createRateLimiter(10),
    key: "test",
    models: ["test-model"],
    ...overrides,
  };
}

describe("handleChat", () => {
  it("answers with the model and cites a known article", async () => {
    const d = deps();
    const result = await handleChat(body, d);
    expect(result.status).toBe(200);
    expect(result.json).toEqual({
      answer: "Обычно нужен залог.",
      sources: [{ slug: "housing-rent", title: "ru:housing-rent" }],
      mode: "ai",
    });
    expect(d.call).toHaveBeenCalledTimes(1);
    expect(d.call).toHaveBeenCalledWith(expect.objectContaining({ model: "test-model" }));
  });

  it("tries the next model when the first is overloaded or slow", async () => {
    const call = vi.fn<GeminiCall>(async ({ model }) => {
      if (model === "busy-model") throw new GeminiError("timeout", "slow");
      return "Ответ [[housing-rent]]";
    });
    const result = await handleChat(body, deps({ call, models: ["busy-model", "spare-model"] }));
    expect(result.json).toMatchObject({ mode: "ai" });
    expect(call.mock.calls.map(([p]) => p.model)).toEqual(["busy-model", "spare-model"]);
  });

  it("keeps the whole wait within 20 seconds when models time out", async () => {
    let clock = 0;
    const call = vi.fn<GeminiCall>(async ({ timeoutMs }) => {
      clock += timeoutMs; // модель молчала до конца отведённого времени
      throw new GeminiError("timeout", "slow");
    });
    await handleChat(body, deps({ call, models: ["a", "b", "c", "d", "e"], now: () => clock }));
    const timeouts = call.mock.calls.map(([p]) => p.timeoutMs);
    expect(timeouts[0]).toBeLessThan(20_000);
    expect(timeouts.reduce((s, t) => s + t, 0)).toBeLessThanOrEqual(20_000);
    expect(clock).toBeLessThanOrEqual(20_000);
  });

  it("reaches later models when earlier ones fail fast (daily quota 429)", async () => {
    let clock = 0;
    const call = vi.fn<GeminiCall>(async ({ model }) => {
      clock += 300; // 429 приходит почти сразу
      if (model !== "e") throw new GeminiError("rateLimit", "quota", 429);
      return "Ответ [[housing-rent]]";
    });
    const result = await handleChat(body, deps({ call, models: ["a", "b", "c", "d", "e"], now: () => clock }));
    expect(result.json).toMatchObject({ mode: "ai" });
    expect(call).toHaveBeenCalledTimes(5);
  });

  it("falls back after all models fail", async () => {
    const call = vi.fn<GeminiCall>(async () => {
      throw new GeminiError("rateLimit", "quota");
    });
    expect((await handleChat(body, deps({ call, models: ["a", "b"] }))).json).toMatchObject({ mode: "fallback" });
    expect(call).toHaveBeenCalledTimes(2);
  });

  it("does not retry another model when the answer was blocked by safety filters", async () => {
    const call = vi.fn<GeminiCall>(async () => {
      throw new GeminiError("blocked", "safety");
    });
    expect((await handleChat(body, deps({ call, models: ["a", "b"] }))).json).toMatchObject({ mode: "fallback" });
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("returns 429 when the rate limit is exhausted, without calling the model", async () => {
    const d = deps({ limiter: { check: () => false } });
    expect(await handleChat(body, d)).toEqual({ status: 429, json: { error: "rateLimit" } });
    expect(d.call).not.toHaveBeenCalled();
  });

  it("returns 400 for invalid input, without calling the model", async () => {
    const d = deps();
    expect(await handleChat({ ...body, message: "  " }, d)).toEqual({ status: 400, json: { error: "empty" } });
    expect(await handleChat({ ...body, message: "x".repeat(1001) }, d)).toEqual({ status: 400, json: { error: "tooLong" } });
    expect(await handleChat({ ...body, locale: "fr" }, d)).toEqual({ status: 400, json: { error: "invalid" } });
    expect(d.call).not.toHaveBeenCalled();
  });

  it("falls back when there is no API key (call is null)", async () => {
    const result = await handleChat(body, deps({ call: null }));
    expect(result.status).toBe(200);
    expect(result.json).toMatchObject({ mode: "fallback", sources: [{ slug: "housing-rent" }] });
  });

  it("falls back in forced demo mode without calling the model", async () => {
    const d = deps({ demoMode: true });
    expect((await handleChat(body, d)).json).toMatchObject({ mode: "fallback" });
    expect(d.call).not.toHaveBeenCalled();
  });

  for (const kind of ["rateLimit", "timeout", "network", "blocked", "other"] as const) {
    it(`falls back when Gemini fails with ${kind}`, async () => {
      const call = vi.fn<GeminiCall>(async () => {
        throw new GeminiError(kind, "boom");
      });
      const result = await handleChat(body, deps({ call }));
      expect(result.status).toBe(200);
      expect(result.json).toMatchObject({ mode: "fallback" });
    });
  }

  it("falls back on an unexpected error too", async () => {
    const call = vi.fn<GeminiCall>(async () => {
      throw new TypeError("unexpected");
    });
    expect((await handleChat(body, deps({ call }))).json).toMatchObject({ mode: "fallback" });
  });

  it("falls back when the model answer is empty", async () => {
    const call = vi.fn<GeminiCall>(async () => "   ");
    expect((await handleChat(body, deps({ call }))).json).toMatchObject({ mode: "fallback" });
  });

  it("answers a repeated question from the cache without calling the model", async () => {
    const d = deps({ cache: createAnswerCache() });
    const first = await handleChat({ ...body, message: "Сколько стоит аренда?" }, d);
    const second = await handleChat({ ...body, message: "  сколько стоит АРЕНДА " }, d);
    expect(second).toEqual(first);
    expect(d.call).toHaveBeenCalledTimes(1);
  });

  it("does not cache follow-up questions with history", async () => {
    const d = deps({ cache: createAnswerCache() });
    const withHistory = { ...body, history: [{ role: "user", text: "q" }, { role: "model", text: "a" }] };
    await handleChat(withHistory, d);
    await handleChat(withHistory, d);
    expect(d.call).toHaveBeenCalledTimes(2);
  });

  it("does not cache demo-mode answers", async () => {
    const call = vi.fn<GeminiCall>(async () => {
      throw new GeminiError("rateLimit", "quota", 429);
    });
    const cache = createAnswerCache();
    await handleChat(body, deps({ call, cache }));
    const ok = vi.fn<GeminiCall>(async () => "Ответ [[housing-rent]]");
    const result = await handleChat(body, deps({ call: ok, cache }));
    expect(result.json).toMatchObject({ mode: "ai" });
    expect(ok).toHaveBeenCalledTimes(1);
  });

  it("still applies the rate limit to cached questions", async () => {
    const cache = createAnswerCache();
    await handleChat(body, deps({ cache }));
    expect(await handleChat(body, deps({ cache, limiter: { check: () => false } }))).toEqual({
      status: 429,
      json: { error: "rateLimit" },
    });
  });

  it("uses articles of the request language", async () => {
    const d = deps();
    await handleChat({ ...body, locale: "ko", message: "월세" }, d);
    const prompt = vi.mocked(d.call!).mock.calls[0][0];
    expect(prompt.systemInstruction).toContain("ko:housing-rent");
    expect(prompt.systemInstruction).not.toContain("ru:housing-rent");
  });
});
