import { describe, expect, it } from "vitest";
import { historyForRequest, type HistoryItem } from "@/lib/chat/history";
import { MAX_HISTORY, MAX_HISTORY_TURN_LENGTH } from "@/lib/chat/types";

const user = (text: string): HistoryItem => ({ kind: "user", text });
const ai = (text: string): HistoryItem => ({ kind: "answer", text, demo: false });
const demo = (text: string): HistoryItem => ({ kind: "answer", text, demo: true });
const error: HistoryItem = { kind: "error" };

describe("historyForRequest", () => {
  it("sends completed question/answer pairs in order", () => {
    expect(historyForRequest([user("q1"), ai("a1"), user("q2"), ai("a2")])).toEqual([
      { role: "user", text: "q1" },
      { role: "model", text: "a1" },
      { role: "user", text: "q2" },
      { role: "model", text: "a2" },
    ]);
  });

  it("skips a question that ended in an error, so turns keep alternating", () => {
    expect(historyForRequest([user("q1"), error, user("q2"), ai("a2")])).toEqual([
      { role: "user", text: "q2" },
      { role: "model", text: "a2" },
    ]);
  });

  it("skips demo-mode answers together with their question", () => {
    expect(historyForRequest([user("q1"), demo("Похоже, ваш вопрос о…"), user("q2"), ai("a2")])).toEqual([
      { role: "user", text: "q2" },
      { role: "model", text: "a2" },
    ]);
  });

  it("keeps at most MAX_HISTORY turns and always starts with the user", () => {
    const items = Array.from({ length: 5 }, (_, i) => [user(`q${i}`), ai(`a${i}`)]).flat();
    const history = historyForRequest(items);
    expect(history).toHaveLength(MAX_HISTORY);
    expect(history[0]).toEqual({ role: "user", text: "q2" });
    expect(history.at(-1)).toEqual({ role: "model", text: "a4" });
  });

  it("cuts turns longer than the server limit instead of breaking the next request", () => {
    const [, answer] = historyForRequest([user("q"), ai("я".repeat(MAX_HISTORY_TURN_LENGTH + 500))]);
    expect(answer.text.length).toBeLessThanOrEqual(MAX_HISTORY_TURN_LENGTH);
  });
});

describe("showExamples", () => {
  it("keeps example buttons while there is no question yet, even after an empty-input error", async () => {
    const { showExamples } = await import("@/lib/chat/history");
    expect(showExamples([])).toBe(true);
    expect(showExamples([{ kind: "error" }])).toBe(true);
    expect(showExamples([{ kind: "user", text: "q" }])).toBe(false);
    expect(showExamples([{ kind: "user", text: "q" }, { kind: "answer", text: "a", demo: false }])).toBe(false);
  });
});
