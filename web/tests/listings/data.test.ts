import { describe, expect, it } from "vitest";
import { locales } from "@/i18n/routing";
import { CITIES, loadListings, SEED } from "@/lib/listings/load";
import type { ListingKind } from "@/lib/listings/types";

const COUNTS: Record<ListingKind, number> = { job: 8, rent: 8, used: 10 };
const MIN_HOURLY_WAGE_2026 = 10_320;
const CONTACT_RE = /\d{2,3}-\d{3,4}-\d{4}|@|https?:\/\//;

describe("sample listings", () => {
  for (const kind of Object.keys(COUNTS) as ListingKind[]) {
    it(`has ${COUNTS[kind]} ${kind} samples with texts in ru/ko/en`, () => {
      expect(SEED[kind]).toHaveLength(COUNTS[kind]);
      for (const item of SEED[kind]) {
        expect(CITIES, item.id).toContain(item.city);
        for (const locale of locales) {
          const text = item.i18n[locale];
          expect(text?.title.trim(), `${item.id}/${locale}`).toBeTruthy();
          expect(text?.description.trim(), `${item.id}/${locale}`).toBeTruthy();
          expect(text?.district.trim(), `${item.id}/${locale}`).toBeTruthy();
          expect(`${text?.title} ${text?.description}`, `${item.id}/${locale}`).not.toMatch(CONTACT_RE);
        }
      }
    });
  }

  it("uses unique ids", () => {
    const ids = Object.values(SEED).flat().map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("pays at least the 2026 minimum wage per hour and lists visas for jobs", () => {
    for (const job of SEED.job) {
      expect(job.job?.visas.length, job.id).toBeGreaterThan(0);
      if (job.price.unit === "hour") expect(job.price.amount, job.id).toBeGreaterThanOrEqual(MIN_HOURLY_WAGE_2026);
    }
  });

  it("describes housing type for rent and condition for used items", () => {
    for (const r of SEED.rent) expect(["wolse", "jeonse", "share"], r.id).toContain(r.rent?.type);
    for (const u of SEED.used) expect(["new", "good", "used"], u.id).toContain(u.used?.condition);
  });

  it("loads listings in the requested language", () => {
    const ru = loadListings("job", "ru");
    const ko = loadListings("job", "ko");
    expect(ru).toHaveLength(8);
    expect(ru[0].id).toBe(ko[0].id);
    expect(ru[0].title).not.toBe(ko[0].title);
    expect(ru[0].kind).toBe("job");
  });
});
