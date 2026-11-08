import { describe, expect, it } from "vitest";
import { revealSteps } from "@/lib/chat/reveal";

describe("revealSteps", () => {
  it("returns a single empty step for empty text", () => {
    expect(revealSteps("")).toEqual([""]);
  });

  it("grows by words and ends with the full text", () => {
    const steps = revealSteps("один два три");
    expect(steps.at(-1)).toBe("один два три");
    for (let i = 1; i < steps.length; i++) expect(steps[i].startsWith(steps[i - 1])).toBe(true);
    expect(steps.length).toBeGreaterThan(1);
  });

  it("fits a long answer into the time limit", () => {
    const long = Array.from({ length: 2000 }, (_, i) => `слово${i}`).join(" ");
    const steps = revealSteps(long, 2000, 40);
    expect(steps.length).toBeLessThanOrEqual(50);
    expect(steps.at(-1)).toBe(long);
  });

  it("keeps line breaks inside the prefixes", () => {
    const text = "Абзац один.\n\n- пункт\n- пункт два";
    const steps = revealSteps(text);
    expect(steps.at(-1)).toBe(text);
    expect(steps.some((s) => s.includes("\n\n"))).toBe(true);
    for (const s of steps) expect(text.startsWith(s)).toBe(true);
  });
});
