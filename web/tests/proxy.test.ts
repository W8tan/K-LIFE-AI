import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// config в proxy.ts должен быть статическим литералом (так требует Next.js), поэтому
// читаем строку матчера из исходника и разбираем её как JSON-строку: экранирование
// "\\." совпадает с JS, а ошибочное "\." JSON не примет — тест упадёт.
const source = readFileSync(path.join(__dirname, "..", "proxy.ts"), "utf-8");
const literal = source.match(/matcher:\s*("(?:[^"\\]|\\.)*")/)?.[1];

function matches(pathname: string): boolean {
  const pattern = JSON.parse(literal!) as string;
  return new RegExp(`^${pattern}$`).test(pathname);
}

describe("proxy matcher", () => {
  it("is a valid string literal", () => {
    expect(literal).toBeDefined();
    expect(() => JSON.parse(literal!)).not.toThrow();
  });

  it("runs on pages, including paths without a locale", () => {
    for (const p of ["/", "/ru", "/ko/topics/housing-rent", "/topics/housing-rent"]) expect(matches(p), p).toBe(true);
  });

  it("skips the API, Next.js internals and files", () => {
    for (const p of ["/api/chat", "/api/translate-image", "/samples/rent-notice", "/_next/static/x.js", "/favicon.ico", "/file.svg"]) expect(matches(p), p).toBe(false);
  });
});
