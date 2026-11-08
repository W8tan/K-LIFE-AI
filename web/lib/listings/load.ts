import type { Locale } from "@/i18n/routing";
import jobs from "@/content/listings/job.json";
import rent from "@/content/listings/rent.json";
import used from "@/content/listings/used.json";
import type { City, Listing, ListingKind, SeedListing } from "./types";

export const CITIES: City[] = ["seoul", "busan", "incheon", "daegu", "gwangju", "suwon"];

/** Примеры объявлений (демо): вымышленные, тексты на ru/ko/en. */
export const SEED: Record<ListingKind, SeedListing[]> = {
  job: jobs as SeedListing[],
  rent: rent as SeedListing[],
  used: used as SeedListing[],
};

/** Примеры раздела на языке пользователя. */
export function loadListings(kind: ListingKind, locale: Locale): Listing[] {
  return SEED[kind].map(({ i18n, job, ...rest }) => ({
    ...rest,
    kind,
    title: i18n[locale].title,
    description: i18n[locale].description,
    district: i18n[locale].district,
    ...(job ? { job: { visas: job.visas, schedule: job.schedule[locale], employer: job.employer[locale] } } : {}),
  }));
}
