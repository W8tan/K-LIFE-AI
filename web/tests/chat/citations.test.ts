import { describe, expect, it } from "vitest";
import { extractCitations } from "@/lib/chat/citations";
import { makeTopic } from "./helpers";

const known = [makeTopic("housing-rent", { title: "Аренда жилья" }), makeTopic("part-time-work", { title: "Подработка" })];

describe("extractCitations", () => {
  it("removes markers from the text and lists known articles as sources", () => {
    const result = extractCitations("Нужен залог [[housing-rent]]. Подробности [[fake-topic]].", known);
    expect(result.text).toBe("Нужен залог. Подробности.");
    expect(result.sources).toEqual([{ slug: "housing-rent", title: "Аренда жилья" }]);
  });

  it("returns no sources for an answer without markers", () => {
    expect(extractCitations("Обратитесь в 1345.", known)).toEqual({ text: "Обратитесь в 1345.", sources: [] });
  });

  it("lists a repeated source once, in order of first appearance", () => {
    const result = extractCitations("А [[part-time-work]]. Б [[housing-rent]]. В [[part-time-work]].", known);
    expect(result.sources.map((s) => s.slug)).toEqual(["part-time-work", "housing-rent"]);
    expect(result.text).toBe("А. Б. В.");
  });

  it("tolerates spaces and case inside the marker", () => {
    expect(extractCitations("Да [[ Housing-Rent ]]", known).sources).toEqual([{ slug: "housing-rent", title: "Аренда жилья" }]);
  });

  it("keeps paragraphs and does not leave double spaces", () => {
    const result = extractCitations("Первое [[housing-rent]] и второе.\n\nТретье [[fake]] , четвёртое.", known);
    expect(result.text).toBe("Первое и второе.\n\nТретье, четвёртое.");
  });
});
