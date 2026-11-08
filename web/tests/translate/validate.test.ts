import { describe, expect, it } from "vitest";
import { MAX_IMAGE_BYTES, validateImageRequest, validateTextRequest } from "@/lib/translate/validate";

const dataUrl = (mime: string, bytes: number) => `data:${mime};base64,${Buffer.alloc(bytes, 1).toString("base64")}`;

describe("validateImageRequest", () => {
  it("принимает JPEG, PNG и WebP", () => {
    for (const mime of ["image/jpeg", "image/png", "image/webp"]) {
      const r = validateImageRequest({ locale: "ru", image: dataUrl(mime, 10) });
      expect(r).toEqual({ ok: true, value: { locale: "ru", mime, base64: Buffer.alloc(10, 1).toString("base64") } });
    }
  });

  it("4 МБ проходит, 4 МБ + 1 байт — tooLarge", () => {
    expect(validateImageRequest({ locale: "en", image: dataUrl("image/png", MAX_IMAGE_BYTES) }).ok).toBe(true);
    expect(validateImageRequest({ locale: "en", image: dataUrl("image/png", MAX_IMAGE_BYTES + 1) })).toEqual({ ok: false, error: "tooLarge" });
  });

  it("другой тип — type", () => {
    expect(validateImageRequest({ locale: "ru", image: dataUrl("image/gif", 10) })).toEqual({ ok: false, error: "type" });
  });

  it("битый data URL, нет языка, не объект — invalid", () => {
    expect(validateImageRequest({ locale: "ru", image: "data:image/png;base64,!!!" })).toEqual({ ok: false, error: "invalid" });
    expect(validateImageRequest({ locale: "ru", image: "hello" })).toEqual({ ok: false, error: "invalid" });
    expect(validateImageRequest({ locale: "de", image: dataUrl("image/png", 10) })).toEqual({ ok: false, error: "invalid" });
    expect(validateImageRequest({ locale: "ru", image: "data:image/png;base64," })).toEqual({ ok: false, error: "invalid" });
    expect(validateImageRequest(null)).toEqual({ ok: false, error: "invalid" });
  });
});

describe("validateTextRequest", () => {
  it("принимает пару языков и обрезает пробелы", () => {
    expect(validateTextRequest({ from: "ru", to: "ko", text: "  Привет  " })).toEqual({ ok: true, value: { from: "ru", to: "ko", text: "Привет" } });
  });
  it("from = to и неизвестный язык — invalid", () => {
    expect(validateTextRequest({ from: "ko", to: "ko", text: "안녕" })).toEqual({ ok: false, error: "invalid" });
    expect(validateTextRequest({ from: "de", to: "ko", text: "Hallo" })).toEqual({ ok: false, error: "invalid" });
    expect(validateTextRequest({ from: "ru", to: "ko", text: 5 })).toEqual({ ok: false, error: "invalid" });
  });
  it("пусто — empty, 1001 символ — tooLong, 1000 — можно", () => {
    expect(validateTextRequest({ from: "ru", to: "ko", text: "   " })).toEqual({ ok: false, error: "empty" });
    expect(validateTextRequest({ from: "ru", to: "ko", text: "а".repeat(1001) })).toEqual({ ok: false, error: "tooLong" });
    expect(validateTextRequest({ from: "ru", to: "ko", text: "а".repeat(1000) }).ok).toBe(true);
  });
});
