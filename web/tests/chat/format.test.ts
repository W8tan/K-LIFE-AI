import { describe, expect, it } from "vitest";
import { parseAnswerBlocks } from "@/lib/chat/format";

describe("parseAnswerBlocks", () => {
  it("splits paragraphs by empty lines", () => {
    expect(parseAnswerBlocks("Первый.\n\nВторой.")).toEqual([
      { kind: "p", text: "Первый." },
      { kind: "p", text: "Второй." },
    ]);
  });

  it("recognises bullet and numbered lists", () => {
    expect(parseAnswerBlocks("- один\n- два")).toEqual([{ kind: "ul", items: ["один", "два"] }]);
    expect(parseAnswerBlocks("* один\n* два")).toEqual([{ kind: "ul", items: ["один", "два"] }]);
    expect(parseAnswerBlocks("1. один\n2) два")).toEqual([{ kind: "ol", items: ["один", "два"] }]);
  });

  it("handles a paragraph followed by a list without an empty line", () => {
    expect(parseAnswerBlocks("Нужно:\n- паспорт\n- фото")).toEqual([
      { kind: "p", text: "Нужно:" },
      { kind: "ul", items: ["паспорт", "фото"] },
    ]);
  });

  it("produces no empty blocks or items from mixed messy input", () => {
    const blocks = parseAnswerBlocks("\n\nТекст\n\n\n- a\n-   \n\n1. b\n\n\n");
    expect(blocks).toEqual([
      { kind: "p", text: "Текст" },
      { kind: "ul", items: ["a"] },
      { kind: "ol", items: ["b"] },
    ]);
  });

  it("strips **bold** markers to plain text (no HTML)", () => {
    expect(parseAnswerBlocks("**Важно**: срок <b>90</b> дней")).toEqual([
      { kind: "p", text: "Важно: срок <b>90</b> дней" },
    ]);
  });

  it("joins wrapped lines of one paragraph with a space", () => {
    expect(parseAnswerBlocks("строка один\nстрока два")).toEqual([{ kind: "p", text: "строка один строка два" }]);
  });

  it("returns no blocks for an empty answer", () => {
    expect(parseAnswerBlocks("   ")).toEqual([]);
  });
});
