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

  it("прикладывает изображение к последнему сообщению пользователя", async () => {
    let seen: Parameters<GenerateFn>[0] | undefined;
    const call = createGeminiCall("TEST-KEY", async (request) => {
      seen = request;
      return { text: "ok" };
    });
    await call({ ...params, inlineImage: { mime: "image/png", base64: "AAAA" } });
    expect(seen?.contents).toEqual([{ role: "user", parts: [{ text: "q" }, { inlineData: { mimeType: "image/png", data: "AAAA" } }] }]);
    expect(params.contents[0].parts).toHaveLength(1);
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

  it("keeps the HTTP status for diagnostics", async () => {
    try {
      await createGeminiCall("TEST-KEY", async () => Promise.reject(Object.assign(new Error("overloaded"), { status: 503 })))(params);
      expect.unreachable();
    } catch (error) {
      expect((error as GeminiError).status).toBe(503);
      expect((error as GeminiError).kind).toBe("other");
    }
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

describe("modelsFromEnv", () => {
  it("uses the default chain when GEMINI_MODEL is empty", async () => {
    const { modelsFromEnv, DEFAULT_GEMINI_MODELS } = await import("@/lib/chat/gemini");
    expect(modelsFromEnv(undefined)).toEqual(DEFAULT_GEMINI_MODELS);
    expect(modelsFromEnv("  ")).toEqual(DEFAULT_GEMINI_MODELS);
    expect(DEFAULT_GEMINI_MODELS.length).toBeGreaterThanOrEqual(2);
  });

  it("accepts one model or a comma-separated chain", async () => {
    const { modelsFromEnv } = await import("@/lib/chat/gemini");
    expect(modelsFromEnv("gemini-x")).toEqual(["gemini-x"]);
    expect(modelsFromEnv(" gemini-x , gemini-y ,")).toEqual(["gemini-x", "gemini-y"]);
  });
});

describe("default model chain", () => {
  it("has at least 4 models so free daily quotas add up", async () => {
    const { DEFAULT_GEMINI_MODELS } = await import("@/lib/chat/gemini");
    expect(DEFAULT_GEMINI_MODELS.length).toBeGreaterThanOrEqual(4);
    expect(new Set(DEFAULT_GEMINI_MODELS).size).toBe(DEFAULT_GEMINI_MODELS.length);
  });
});
