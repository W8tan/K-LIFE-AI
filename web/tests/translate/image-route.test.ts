import { afterEach, describe, expect, it, vi } from "vitest";
import type { GeminiCall } from "@/lib/chat/gemini";
import { handleImageTranslate, type ImageDeps } from "@/lib/translate/handle-image";

const IMAGE = `data:image/png;base64,${Buffer.from("secret-photo-bytes").toString("base64")}`;
const GOOD = JSON.stringify({ sourceLanguage: "ko", translation: "Перевод", summary: "Итог", actions: ["Сделать"], keyFacts: [], topic: "housing-rent" });

function deps(over: Partial<ImageDeps> = {}): ImageDeps {
  return { call: vi.fn(async () => GOOD), limiter: { check: () => true }, key: "ip", models: ["a"], ...over };
}

afterEach(() => vi.restoreAllMocks());

describe("handleImageTranslate", () => {
  it("лимит — 429 без вызова модели", async () => {
    const d = deps({ limiter: { check: () => false } });
    expect(await handleImageTranslate({ locale: "ru", image: IMAGE }, d)).toEqual({ status: 429, json: { error: "rateLimit" } });
    expect(d.call).not.toHaveBeenCalled();
  });

  it("неверное фото — 400 с причиной", async () => {
    expect(await handleImageTranslate({ locale: "ru", image: "data:image/gif;base64,AAAA" }, deps())).toEqual({ status: 400, json: { error: "type" } });
    expect(await handleImageTranslate({ locale: "ru" }, deps())).toEqual({ status: 400, json: { error: "invalid" } });
  });

  it("модель вернула мусор — 503 unparsable", async () => {
    const d = deps({ call: vi.fn(async () => "Извините, не могу") });
    expect(await handleImageTranslate({ locale: "ru", image: IMAGE }, d)).toEqual({ status: 503, json: { error: "unparsable" } });
  });

  it("нет ключа или модели молчат — 503 unavailable", async () => {
    expect(await handleImageTranslate({ locale: "ru", image: IMAGE }, deps({ call: null }))).toEqual({ status: 503, json: { error: "unavailable" } });
    const failing: GeminiCall = vi.fn(async () => {
      throw new Error("down");
    });
    expect(await handleImageTranslate({ locale: "ru", image: IMAGE }, deps({ call: failing }))).toEqual({ status: 503, json: { error: "unavailable" } });
  });

  it("успех — поля перевода; фото уходит в модель, но не в лог", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const call = vi.fn<GeminiCall>(async () => GOOD);
    const r = await handleImageTranslate({ locale: "en", image: IMAGE }, deps({ call }));
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ translation: "Перевод", topic: "housing-rent", actions: ["Сделать"] });
    expect(call.mock.calls[0][0].inlineImage).toEqual({ mime: "image/png", base64: Buffer.from("secret-photo-bytes").toString("base64") });
    const logged = JSON.stringify([...warn.mock.calls, ...log.mock.calls]);
    expect(logged).not.toContain(Buffer.from("secret-photo-bytes").toString("base64"));
  });
});
