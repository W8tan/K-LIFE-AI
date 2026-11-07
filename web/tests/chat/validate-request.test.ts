import { describe, expect, it } from "vitest";
import { validateChatRequest } from "@/lib/chat/validate-request";

const ok = { locale: "ru", message: "Можно ли подрабатывать?", history: [] };

describe("validateChatRequest", () => {
  it("accepts a valid request and trims the message", () => {
    expect(validateChatRequest({ ...ok, message: "  вопрос  " })).toEqual({
      ok: true,
      value: { locale: "ru", message: "вопрос", history: [] },
    });
  });

  it("rejects an empty or whitespace-only message as empty", () => {
    expect(validateChatRequest({ ...ok, message: "   " })).toEqual({ ok: false, error: "empty" });
    expect(validateChatRequest({ ...ok, message: "" })).toEqual({ ok: false, error: "empty" });
  });

  it("accepts exactly 1000 characters and rejects 1001 as tooLong", () => {
    expect(validateChatRequest({ ...ok, message: "я".repeat(1000) }).ok).toBe(true);
    expect(validateChatRequest({ ...ok, message: "я".repeat(1001) })).toEqual({ ok: false, error: "tooLong" });
  });

  it("rejects an unknown locale, bad history and non-objects as invalid", () => {
    expect(validateChatRequest({ ...ok, locale: "fr" })).toEqual({ ok: false, error: "invalid" });
    const turn = { role: "user", text: "x" };
    expect(validateChatRequest({ ...ok, history: Array(7).fill(turn) })).toEqual({ ok: false, error: "invalid" });
    expect(validateChatRequest({ ...ok, history: [{ role: "system", text: "x" }] })).toEqual({ ok: false, error: "invalid" });
    expect(validateChatRequest({ ...ok, history: [{ role: "user", text: 5 }] })).toEqual({ ok: false, error: "invalid" });
    expect(validateChatRequest({ ...ok, message: 42 })).toEqual({ ok: false, error: "invalid" });
    expect(validateChatRequest(null)).toEqual({ ok: false, error: "invalid" });
    expect(validateChatRequest("text")).toEqual({ ok: false, error: "invalid" });
  });

  it("accepts up to 6 history turns and treats a missing history as empty", () => {
    const turns = Array.from({ length: 6 }, (_, i) => ({ role: i % 2 ? "model" : "user", text: `t${i}` }));
    expect(validateChatRequest({ ...ok, history: turns }).ok).toBe(true);
    expect(validateChatRequest({ locale: "en", message: "hi" })).toEqual({
      ok: true,
      value: { locale: "en", message: "hi", history: [] },
    });
  });

  it("rejects an over-long history turn", () => {
    expect(validateChatRequest({ ...ok, history: [{ role: "model", text: "x".repeat(4001) }] })).toEqual({
      ok: false,
      error: "invalid",
    });
  });
});
