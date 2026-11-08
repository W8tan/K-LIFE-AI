import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { HEADER_HEIGHT, STICKY_BELOW_HEADER } from "@/lib/app/layout";

const read = (file: string) => readFileSync(path.join(__dirname, "..", file), "utf-8");

describe("липкая шапка и вкладки раздела", () => {
  it("вкладки прилипают ровно под шапкой фиксированной высоты", () => {
    expect(HEADER_HEIGHT).toMatch(/^h-\[(\d+)px\]$/);
    expect(STICKY_BELOW_HEADER).toBe(`top-[${HEADER_HEIGHT.slice(3, -1)}]`);
  });

  it("шапка использует фиксированную высоту, метка демо — вне липкой шапки", () => {
    const header = read("components/app/SectionHeader.tsx");
    expect(header).toContain("HEADER_HEIGHT");
    const sticky = header.slice(header.indexOf("<header"), header.indexOf("</header>"));
    expect(sticky).not.toContain("demoBadge");
    expect(header).toContain("demoBadge");
  });

  it("Segmented берёт отступ из общей константы", () => {
    const seg = read("components/app/Segmented.tsx");
    expect(seg).toContain("STICKY_BELOW_HEADER");
    expect(seg).not.toMatch(/top-\[\d+px\]/);
  });
});
