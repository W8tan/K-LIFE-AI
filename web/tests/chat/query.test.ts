import { describe, expect, it } from "vitest";
import { initialQuestion } from "@/lib/chat/query";

describe("initialQuestion", () => {
  it("ignores missing and blank values", () => {
    expect(initialQuestion(null)).toBe("");
    expect(initialQuestion(undefined)).toBe("");
    expect(initialQuestion("")).toBe("");
    expect(initialQuestion("   ")).toBe("");
  });

  it("trims a normal question", () => {
    expect(initialQuestion("  Как оформить ARC?  ")).toBe("Как оформить ARC?");
  });

  it("takes the first value of an array", () => {
    expect(initialQuestion(["первый", "второй"])).toBe("первый");
  });

  it("cuts to 1000 characters", () => {
    expect(initialQuestion("я".repeat(1500))).toHaveLength(1000);
  });

  it("returns markup as plain text (it goes into the input value, not HTML)", () => {
    expect(initialQuestion("<img src=x onerror=alert(1)>")).toBe("<img src=x onerror=alert(1)>");
  });
});
