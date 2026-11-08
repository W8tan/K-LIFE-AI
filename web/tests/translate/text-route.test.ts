import { describe, expect, it, vi } from "vitest";
import { createAnswerCache } from "@/lib/chat/cache";
import { GeminiError, type GeminiCall } from "@/lib/chat/gemini";
import { handleTextTranslate, type TextDeps } from "@/lib/translate/handle-text";

function deps(over: Partial<TextDeps> = {}): TextDeps {
  return {
    call: vi.fn<GeminiCall>(async () => "안녕하세요"),
    limiter: { check: () => true },
    key: "ip",
    models: ["a"],
    cache: createAnswerCache<string>(),
    ...over,
  };
}

describe("handleTextTranslate", () => {
  it("from = to — 400 без вызова модели", async () => {
    const d = deps();
    expect(await handleTextTranslate({ from: "ko", to: "ko", text: "안녕" }, d)).toEqual({ status: 400, json: { error: "invalid" } });
    expect(d.call).not.toHaveBeenCalled();
  });

  it("перевод; повтор той же фразы — из кэша", async () => {
    const d = deps();
    expect(await handleTextTranslate({ from: "ru", to: "ko", text: "Здравствуйте" }, d)).toEqual({ status: 200, json: { translation: "안녕하세요" } });
    expect(await handleTextTranslate({ from: "ru", to: "ko", text: "  здравствуйте " }, d)).toEqual({ status: 200, json: { translation: "안녕하세요" } });
    expect(d.call).toHaveBeenCalledTimes(1);
  });

  it("лимит — 429", async () => {
    expect(await handleTextTranslate({ from: "ru", to: "ko", text: "Да" }, deps({ limiter: { check: () => false } }))).toEqual({ status: 429, json: { error: "rateLimit" } });
  });

  it("все модели падают или нет ключа — 503", async () => {
    const failing = vi.fn<GeminiCall>(async () => {
      throw new GeminiError("rateLimit", "quota", 429);
    });
    expect(await handleTextTranslate({ from: "ru", to: "ko", text: "Да" }, deps({ call: failing, models: ["a", "b"] }))).toEqual({ status: 503, json: { error: "unavailable" } });
    expect(await handleTextTranslate({ from: "ru", to: "ko", text: "Да" }, deps({ call: null }))).toEqual({ status: 503, json: { error: "unavailable" } });
  });
});
