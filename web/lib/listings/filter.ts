import type { Listing, RentType, Visa } from "./types";

export type ListingFilters = {
  query?: string;
  city?: string;
  visa?: Visa;
  rentType?: RentType;
  /** Максимальная плата в месяц (жильё без ежемесячной платы, например 전세, проходит). */
  maxMonthly?: number;
  freeOnly?: boolean;
};

/** Поиск и фильтры; свои объявления — сверху, затем новые. */
export function filterListings(items: Listing[], f: ListingFilters): Listing[] {
  const query = f.query?.trim().toLowerCase();
  return items
    .filter((item) => {
      if (query && !`${item.title} ${item.description}`.toLowerCase().includes(query)) return false;
      if (f.city && item.city !== f.city) return false;
      if (f.visa && !item.job?.visas.includes(f.visa)) return false;
      if (f.rentType && item.rent?.type !== f.rentType) return false;
      if (f.maxMonthly !== undefined && item.price.unit === "month" && (item.price.amount ?? 0) > f.maxMonthly) return false;
      if (f.freeOnly && !item.used?.free) return false;
      return true;
    })
    .sort((a, b) => Number(Boolean(b.own)) - Number(Boolean(a.own)) || b.createdAt.localeCompare(a.createdAt));
}
