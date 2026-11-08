import { describe, expect, it } from "vitest";
import { filterListings } from "@/lib/listings/filter";
import type { Listing } from "@/lib/listings/types";

function make(id: string, overrides: Partial<Listing> = {}): Listing {
  return {
    id,
    kind: "job",
    createdAt: "2026-11-01T10:00:00Z",
    title: `Title ${id}`,
    description: "",
    city: "seoul",
    district: "Mapo",
    price: { amount: 11000, unit: "hour" },
    ...overrides,
  };
}

describe("filterListings", () => {
  it("searches title and description without case", () => {
    const items = [make("a", { title: "Помощник в КАФЕ" }), make("b", { description: "работа на складе" }), make("c")];
    expect(filterListings(items, { query: "кафе" }).map((i) => i.id)).toEqual(["a"]);
    expect(filterListings(items, { query: "  СКЛАД " }).map((i) => i.id)).toEqual(["b"]);
  });

  it("filters by city and visa", () => {
    const items = [
      make("a", { city: "busan", job: { visas: ["E-9"], schedule: "", employer: "" } }),
      make("b", { city: "seoul", job: { visas: ["D-2", "F"], schedule: "", employer: "" } }),
    ];
    expect(filterListings(items, { city: "busan" }).map((i) => i.id)).toEqual(["a"]);
    expect(filterListings(items, { visa: "D-2" }).map((i) => i.id)).toEqual(["b"]);
  });

  it("filters housing by type and maximum monthly payment", () => {
    const items = [
      make("a", { kind: "rent", price: { amount: 500000, unit: "month", deposit: 5000000 }, rent: { type: "wolse" } }),
      make("b", { kind: "rent", price: { amount: 450000, unit: "month" }, rent: { type: "share" } }),
      make("c", { kind: "rent", price: { amount: null, unit: "deposit", deposit: 120000000 }, rent: { type: "jeonse" } }),
    ];
    expect(filterListings(items, { rentType: "share" }).map((i) => i.id)).toEqual(["b"]);
    expect(filterListings(items, { maxMonthly: 460000 }).map((i) => i.id).sort()).toEqual(["b", "c"]);
  });

  it("shows only free items when asked", () => {
    const items = [
      make("a", { kind: "used", price: { amount: 0, unit: "once" }, used: { condition: "used", free: true } }),
      make("b", { kind: "used", price: { amount: 30000, unit: "once" }, used: { condition: "good", free: false } }),
    ];
    expect(filterListings(items, { freeOnly: true }).map((i) => i.id)).toEqual(["a"]);
  });

  it("puts own listings first, then newest first", () => {
    const items = [
      make("old", { createdAt: "2026-10-01T00:00:00Z" }),
      make("new", { createdAt: "2026-11-05T00:00:00Z" }),
      make("mine", { createdAt: "2026-09-01T00:00:00Z", own: true }),
    ];
    expect(filterListings(items, {}).map((i) => i.id)).toEqual(["mine", "new", "old"]);
  });

  it("returns an empty list when nothing matches", () => {
    expect(filterListings([make("a")], { query: "нет такого" })).toEqual([]);
  });
});
