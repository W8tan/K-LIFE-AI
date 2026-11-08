import { describe, expect, it } from "vitest";
import { parseImageResult } from "@/lib/translate/parse";

const good = {
  sourceLanguage: "ko",
  translation: "Арендная плата повышается с 1 декабря.",
  summary: "Хозяин поднимает плату.",
  actions: ["Проверьте договор"],
  keyFacts: [{ label: "Дата", value: "1 декабря" }],
  topic: "housing-rent",
};

describe("parseImageResult", () => {
  it("чистый JSON", () => {
    expect(parseImageResult(JSON.stringify(good))).toEqual(good);
  });
  it("JSON внутри ```json```", () => {
    expect(parseImageResult("```json\n" + JSON.stringify(good) + "\n```")).toEqual(good);
  });
  it("лишний текст вокруг", () => {
    expect(parseImageResult("Вот результат: " + JSON.stringify(good) + " Готово.")).toEqual(good);
  });
  it("нет translation — null", () => {
    const { translation: _t, ...rest } = good;
    void _t;
    expect(parseImageResult(JSON.stringify(rest))).toBeNull();
  });
  it("topic не из справочника — без topic", () => {
    const r = parseImageResult(JSON.stringify({ ...good, topic: "fake" }));
    expect(r).not.toBeNull();
    expect(r).not.toHaveProperty("topic");
  });
  it("actions не массив — null; не JSON — null", () => {
    expect(parseImageResult(JSON.stringify({ ...good, actions: "проверьте" }))).toBeNull();
    expect(parseImageResult("Не могу прочитать документ")).toBeNull();
  });
  it("нет поля actions — пустой список, перевод не теряется", () => {
    const { actions: _a, ...rest } = good;
    void _a;
    expect(parseImageResult(JSON.stringify(rest))?.actions).toEqual([]);
  });
  it("плохие keyFacts отбрасываются, нет keyFacts — пустой список", () => {
    const { keyFacts: _k, ...rest } = good;
    void _k;
    expect(parseImageResult(JSON.stringify(rest))?.keyFacts).toEqual([]);
    expect(parseImageResult(JSON.stringify({ ...good, keyFacts: [{ label: "x" }, good.keyFacts[0]] }))?.keyFacts).toEqual(good.keyFacts);
  });
});
