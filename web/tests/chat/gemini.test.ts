import { describe, expect, it } from "vitest";
import { createGeminiCall, GeminiError, type GenerateFn } from "@/lib/chat/gemini";

const params = {
  systemInstruction: "rules",
  contents: [{ role: "user" as const, parts: [{ text: "q" }] }],
  model: "m",
  timeoutMs: 1000,
};

async function kindOf(generate: GenerateFn, timeoutMs = 1000): Promise<string> {
  try {
    await createGeminiCall("TEST-KEY", generate)({ ...params, timeoutMs });
    return "no error";
  } catch (error) {
    return error instanceof GeminiError ? error.kind : `other error: ${error}`;
  }
}

describe("createGeminiCall", () => {
  it("passes system instruction, contents, model and an abort signal", async () => {
    let seen: Parameters<GenerateFn>[0] | undefined;
    const call = createGeminiCall("TEST-KEY", async (request) => {
      seen = request;
      return { text: "ответ" };
    });
    expect(await call(params)).toBe("ответ");
    expect(seen?.model).toBe("m");
    expect(seen?.contents).toEqual(params.contents);
    expect(seen?.config.systemInstruction).toBe("rules");
    expect(seen?.config.abortSignal).toBeInstanceOf(AbortSignal);
  });

  it("times out as 'timeout' when the request does not finish", async () => {
    const hang: GenerateFn = (request) =>
      new Promise((_, reject) => request.config.abortSignal.addEventListener("abort", () => reject(new Error("aborted"))));
    expect(await kindOf(hang, 10)).toBe("timeout");
  });

  it("classifies HTTP 429 as rateLimit and other HTTP errors as other", async () => {
    expect(await kindOf(async () => Promise.reject(Object.assign(new Error("quota"), { status: 429 })))).toBe("rateLimit");
    expect(await kindOf(async () => Promise.reject(Object.assign(new Error("bad"), { status: 400 })))).toBe("other");
  });

  it("classifies a fetch failure as network", async () => {
    expect(await kindOf(async () => Promise.reject(new TypeError("fetch failed")))).toBe("network");
  });

  it("classifies a blocked or empty response as blocked", async () => {
    expect(await kindOf(async () => ({ text: undefined, promptFeedback: { blockReason: "SAFETY" } }))).toBe("blocked");
    expect(await kindOf(async () => ({ text: "" }))).toBe("blocked");
  });

  it("never puts the API key into error messages", async () => {
    try {
      await createGeminiCall("TEST-KEY", async () => Promise.reject(new Error("failed for key TEST-KEY")))(params);
    } catch (error) {
      expect(String((error as Error).message)).not.toContain("TEST-KEY");
    }
  });
});
