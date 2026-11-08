import type { Locale } from "@/i18n/routing";

export type ListingKind = "job" | "rent" | "used";
export type Visa = "D-2" | "D-4" | "E-9" | "E-7" | "H-2" | "F";
export type RentType = "wolse" | "jeonse" | "share";
export type City = "seoul" | "busan" | "incheon" | "daegu" | "gwangju" | "suwon";

export type Price = {
  /** null — цена не указана (например, 전세 — только залог). */
  amount: number | null;
  unit: "hour" | "month" | "once" | "deposit";
  deposit?: number;
};

/** Объявление в интерфейсе (тексты уже на языке пользователя). */
export type Listing = {
  id: string;
  kind: ListingKind;
  createdAt: string;
  title: string;
  description: string;
  city: string;
  district: string;
  price: Price;
  job?: { visas: Visa[]; schedule: string; employer: string };
  rent?: { type: RentType; areaM2?: number; station?: string };
  used?: { condition: "new" | "good" | "used"; free: boolean };
  /** data URL — только у своих объявлений. */
  photo?: string;
  own?: boolean;
};

/** Пример объявления в файле: тексты на трёх языках. */
export type SeedListing = Omit<Listing, "kind" | "title" | "description" | "district" | "photo" | "own" | "job"> & {
  job?: { visas: Visa[]; schedule: Record<Locale, string>; employer: Record<Locale, string> };
  i18n: Record<Locale, { title: string; description: string; district: string }>;
};
