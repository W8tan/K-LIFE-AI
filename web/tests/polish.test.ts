import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { closeOnEscape, isFormDirty } from "@/lib/app/sheet";
import { queryFromSearch } from "@/lib/app/locale-href";
import { sampleError } from "@/lib/translate/sample";

const read = (file: string) => readFileSync(path.join(__dirname, "..", file), "utf-8");

describe("нижние окна", () => {
  it("пустая форма — не «грязная»; любое введённое поле или фото — «грязная»", () => {
    expect(isFormDirty({ title: "", amount: "", district: "  ", description: "" })).toBe(false);
    expect(isFormDirty({ title: "Велосипед", amount: "" })).toBe(true);
    expect(isFormDirty({ title: "", photo: "data:image/jpeg;base64,x" })).toBe(true);
  });

  it("Escape вызывает закрытие, другие клавиши — нет", () => {
    let closed = 0;
    const handler = closeOnEscape(() => closed++);
    handler({ key: "Enter" });
    expect(closed).toBe(0);
    handler({ key: "Escape" });
    expect(closed).toBe(1);
  });

  it("форма не закрывается тапом мимо, если что-то введено; оба окна слушают Escape", () => {
    const form = read("components/listings/ListingForm.tsx");
    expect(form).toContain("isFormDirty");
    expect(form).toContain("useEscape");
    expect(read("components/listings/ListingDetail.tsx")).toContain("useEscape");
  });
});

describe("смена языка", () => {
  it("сохраняет параметры адреса (?q=)", () => {
    expect(queryFromSearch("?q=%D0%BF%D1%80%D0%B8%D0%B2%D0%B5%D1%82")).toEqual({ q: "привет" });
    expect(queryFromSearch("")).toEqual({});
    expect(queryFromSearch("?a=1&b=2")).toEqual({ a: "1", b: "2" });
  });

  it("на странице статьи есть переключатель языка", () => {
    expect(read("components/ArticleView.tsx")).toContain("LanguageSwitcher");
  });
});

describe("загрузка примера документа", () => {
  it("ошибка сервера или не картинка — код sample, картинка — без ошибки", () => {
    expect(sampleError(false, "image/png")).toBe("sample");
    expect(sampleError(true, "text/html")).toBe("sample");
    expect(sampleError(true, "")).toBe("sample");
    expect(sampleError(true, "image/png")).toBeNull();
  });

  it("у ошибки sample есть текст на всех языках", () => {
    for (const locale of ["ru", "ko", "en"]) {
      const messages = JSON.parse(read(`messages/${locale}.json`));
      expect(messages.photo.errors.sample, locale).toBeTruthy();
    }
  });
});
