import { describe, expect, it, vi } from "vitest";
import { GeminiError, type GeminiCall } from "@/lib/chat/gemini";
import { runWithModels } from "@/lib/translate/run";

const request = { systemInstruction: "sys", contents: [{ role: "user" as const, parts: [{ text: "hi" }] }] };

describe("runWithModels", () => {
  it("первая модель 429 — отвечает вторая", async () => {
    const call: GeminiCall = vi.fn(async ({ model }) => {
      if (model === "a") throw new GeminiError("rateLimit", "quota", 429);
      return "ответ";
    });
    expect(await runWithModels(call, ["a", "b"], request)).toBe("ответ");
    expect(call).toHaveBeenCalledTimes(2);
  });

  it("все модели падают — null", async () => {
    const call: GeminiCall = vi.fn(async () => {
      throw new GeminiError("other", "down", 503);
    });
    expect(await runWithModels(call, ["a", "b", "c"], request)).toBeNull();
    expect(call).toHaveBeenCalledTimes(3);
  });

  it("бюджет 20 с исчерпан — следующую модель не пробуем", async () => {
    let t = 0;
    const call: GeminiCall = vi.fn(async () => {
      t += 19_500;
      throw new GeminiError("timeout", "slow");
    });
    expect(await runWithModels(call, ["a", "b"], request, () => t)).toBeNull();
    expect(call).toHaveBeenCalledTimes(1);
  });
});
