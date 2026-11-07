import { describe, expect, it } from "vitest";
import { extractCitations } from "@/lib/chat/citations";
import { makeTopic } from "./helpers";

const known = [makeTopic("housing-rent", { title: "Аренда жилья" }), makeTopic("part-time-work", { title: "Подработка" })];

describe("extractCitations", () => {
  it("replaces known [[slug]] with the title and drops invented ones", () => {
    const result = extractCitations("См. [[housing-rent]] и [[fake-topic]].", known);
    expect(result.text).toBe("См. «Аренда жилья» и .");
    expect(result.sources).toEqual([{ slug: "housing-rent", title: "Аренда жилья" }]);
  });

  it("returns no sources for an answer without markers", () => {
    expect(extractCitations("Обратитесь в 1345.", known)).toEqual({ text: "Обратитесь в 1345.", sources: [] });
  });

  it("lists a repeated source once, in order of first appearance", () => {
    const result = extractCitations("[[part-time-work]] … [[housing-rent]] … [[part-time-work]]", known);
    expect(result.sources.map((s) => s.slug)).toEqual(["part-time-work", "housing-rent"]);
  });

  it("tolerates spaces and case inside the marker", () => {
    expect(extractCitations("[[ Housing-Rent ]]", known).sources).toEqual([{ slug: "housing-rent", title: "Аренда жилья" }]);
  });
});
