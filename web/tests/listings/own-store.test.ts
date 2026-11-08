import { describe, expect, it } from "vitest";
import { createOwnStore } from "@/lib/listings/own-store";
import type { Listing } from "@/lib/listings/types";

class MemoryStorage {
  data = new Map<string, string>();
  failWrites = false;
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (this.failWrites) throw new DOMException("full", "QuotaExceededError");
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}

const listing = (id: string, kind: Listing["kind"] = "used"): Listing => ({
  id,
  kind,
  createdAt: "2026-11-08T00:00:00Z",
  title: "Велосипед",
  description: "",
  city: "seoul",
  district: "Синчхон",
  price: { amount: 50000, unit: "once" },
});

describe("own listings store", () => {
  it("adds, lists by kind with own flag, and removes", () => {
    const storage = new MemoryStorage();
    const store = createOwnStore(() => storage as unknown as Storage);
    expect(store.add(listing("a"))).toEqual({ ok: true });
    expect(store.add(listing("b", "job"))).toEqual({ ok: true });
    expect(store.list("used").map((l) => [l.id, l.own])).toEqual([["a", true]]);
    store.remove("a");
    expect(store.list("used")).toEqual([]);
    expect(store.list("job")).toHaveLength(1);
  });

  it("reports a full storage and keeps earlier listings", () => {
    const storage = new MemoryStorage();
    const store = createOwnStore(() => storage as unknown as Storage);
    store.add(listing("a"));
    storage.failWrites = true;
    expect(store.add({ ...listing("big"), photo: "data:image/jpeg;base64," + "A".repeat(10) })).toEqual({ ok: false, reason: "quota" });
    expect(store.list("used").map((l) => l.id)).toEqual(["a"]);
  });

  it("works without storage at all", () => {
    const store = createOwnStore(() => {
      throw new Error("blocked");
    });
    expect(store.list("used")).toEqual([]);
    expect(store.add(listing("a"))).toEqual({ ok: false, reason: "unavailable" });
    expect(() => store.remove("a")).not.toThrow();
  });

  it("ignores corrupted saved data", () => {
    const storage = new MemoryStorage();
    storage.setItem("klife.own.v1", "{not json");
    const store = createOwnStore(() => storage as unknown as Storage);
    expect(store.list("used")).toEqual([]);
  });
});
