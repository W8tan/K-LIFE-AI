"use client";

import { MapPin, Plus, Search, ShieldAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { ListingArt } from "@/components/listings/ListingArt";
import { ListingDetail } from "@/components/listings/ListingDetail";
import { ListingForm } from "@/components/listings/ListingForm";
import { Link } from "@/i18n/navigation";
import { filterListings, type ListingFilters } from "@/lib/listings/filter";
import { formatPrice } from "@/lib/listings/format";
import { CITIES } from "@/lib/listings/load";
import type { Listing, ListingKind, RentType, Visa } from "@/lib/listings/types";
import { useOwnListings } from "@/lib/listings/use-own";

const VISAS: Visa[] = ["D-2", "D-4", "E-9", "E-7", "H-2", "F"];
const RENT_TYPES: RentType[] = ["wolse", "jeonse", "share"];
const MAX_MONTHLY = [400000, 500000, 700000, 1000000];

const SEARCH_KEY: Record<ListingKind, string> = { job: "searchJob", rent: "searchRent", used: "searchUsed" };
const POST_KEY: Record<ListingKind, string> = { job: "postJob", rent: "postRent", used: "postUsed" };

/** Лента объявлений раздела: поиск, фильтры, карточки, подробно и размещение своего. */
export function ListingFeed({ kind, items }: { kind: ListingKind; items: Listing[] }) {
  const t = useTranslations("listings");
  const tc = useTranslations("cities");
  const locale = useLocale();
  const own = useOwnListings(kind);
  const [filters, setFilters] = useState<ListingFilters>({});
  const [selected, setSelected] = useState<Listing | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const shown = useMemo(() => filterListings([...own, ...items], filters), [own, items, filters]);
  const labels = { perHour: t("perHour"), perMonth: t("perMonth"), deposit: t("deposit"), free: t("free") };
  const set = (patch: ListingFilters) => setFilters((f) => ({ ...f, ...patch }));
  const cityName = (city: string) => ((CITIES as string[]).includes(city) ? tc(city) : city);

  const select = "rounded-xl border border-line bg-white px-2.5 py-1.5 text-[0.8rem] text-ink";

  return (
    <div className="space-y-3">
      {kind !== "used" && (
        <Link
          href={kind === "job" ? "/topics/job-search" : "/topics/housing-rent"}
          className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-[0.8rem] font-medium text-amber-900 ring-1 ring-amber-200"
        >
          <ShieldAlert size={16} aria-hidden />
          {t(kind === "job" ? "safetyJob" : "safetyRent")}
        </Link>
      )}

      <label className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2">
        <Search size={16} className="text-subtle" aria-hidden />
        <input
          type="search"
          value={filters.query ?? ""}
          onChange={(e) => set({ query: e.target.value })}
          placeholder={t(SEARCH_KEY[kind])}
          className="min-w-0 flex-1 bg-transparent text-[0.9rem] outline-none placeholder:text-subtle"
        />
      </label>

      <div className="flex flex-wrap gap-2">
        {kind !== "rent" && (
          <select aria-label={t("allCities")} value={filters.city ?? ""} onChange={(e) => set({ city: e.target.value || undefined })} className={select}>
            <option value="">{t("allCities")}</option>
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {tc(c)}
              </option>
            ))}
          </select>
        )}
        {kind === "job" && (
          <select aria-label={t("anyVisa")} value={filters.visa ?? ""} onChange={(e) => set({ visa: (e.target.value || undefined) as Visa | undefined })} className={select}>
            <option value="">{t("anyVisa")}</option>
            {VISAS.map((v) => (
              <option key={v} value={v}>
                {v === "F" ? "F-*" : v}
              </option>
            ))}
          </select>
        )}
        {kind === "rent" && (
          <>
            <select aria-label={t("anyType")} value={filters.rentType ?? ""} onChange={(e) => set({ rentType: (e.target.value || undefined) as RentType | undefined })} className={select}>
              <option value="">{t("anyType")}</option>
              {RENT_TYPES.map((r) => (
                <option key={r} value={r}>
                  {t(`type.${r}`)}
                </option>
              ))}
            </select>
            <select
              aria-label={t("anyPrice")}
              value={filters.maxMonthly ?? ""}
              onChange={(e) => set({ maxMonthly: e.target.value ? Number(e.target.value) : undefined })}
              className={select}
            >
              <option value="">{t("anyPrice")}</option>
              {MAX_MONTHLY.map((m) => (
                <option key={m} value={m}>
                  {t("maxMonthly")} {formatPrice({ amount: m, unit: "month" }, locale, labels)}
                </option>
              ))}
            </select>
          </>
        )}
        {kind === "used" && (
          <button
            type="button"
            aria-pressed={Boolean(filters.freeOnly)}
            onClick={() => set({ freeOnly: !filters.freeOnly })}
            className={`rounded-xl px-3 py-1.5 text-[0.8rem] font-medium ring-1 ${filters.freeOnly ? "bg-pink-600 text-white ring-pink-600" : "bg-white text-ink ring-line"}`}
          >
            {t("freeOnly")}
          </button>
        )}
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl bg-white px-4 py-8 text-center text-[0.9rem] text-muted ring-1 ring-line">{t("nothing")}</p>
      ) : (
        <ul className={kind === "used" ? "grid grid-cols-2 gap-2.5" : "space-y-2.5"}>
          {shown.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => setSelected(item)}
                className={`w-full overflow-hidden rounded-2xl border border-line bg-white text-left shadow-sm transition active:scale-[0.99] ${
                  kind === "used" ? "" : "flex gap-3 p-2.5"
                }`}
              >
                <ListingArt listing={item} className={kind === "used" ? "h-28 w-full" : "h-20 w-20 shrink-0 rounded-xl"} />
                <span className={`block min-w-0 ${kind === "used" ? "p-2.5" : "py-0.5"}`}>
                  {item.own && <span className="mb-1 inline-block rounded-full bg-tint-strong px-2 py-0.5 text-[0.65rem] font-bold text-brand">{t("yours")}</span>}
                  <span className="block font-bold leading-snug text-ink">{item.title}</span>
                  <span className="mt-0.5 flex items-center gap-1 text-[0.75rem] text-subtle">
                    <MapPin size={12} aria-hidden />
                    {cityName(item.city)} · {item.district}
                  </span>
                  <span className="mt-1 block text-[0.85rem] font-bold text-brand">{formatPrice(item.price, locale, labels)}</span>
                  {item.job && item.job.visas.length > 0 && (
                    <span className="mt-1 flex flex-wrap gap-1">
                      {item.job.visas.map((v) => (
                        <span key={v} className="rounded-md bg-tint px-1.5 py-0.5 text-[0.65rem] font-bold text-brand-dark">
                          {v === "F" ? "F-*" : v}
                        </span>
                      ))}
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={() => setFormOpen(true)}
        className="sticky bottom-3 ml-auto flex items-center gap-1.5 rounded-full bg-brand px-4 py-2.5 text-[0.9rem] font-bold text-white shadow-lg shadow-brand/30 active:scale-95"
      >
        <Plus size={18} aria-hidden />
        {t(POST_KEY[kind])}
      </button>

      {toast && (
        <p role="status" className="sticky bottom-16 rounded-xl bg-ink px-3 py-2 text-center text-[0.8rem] text-white">
          {toast}
        </p>
      )}

      {selected && (
        <ListingDetail
          listing={selected}
          priceText={formatPrice(selected.price, locale, labels)}
          cityName={cityName(selected.city)}
          onClose={() => setSelected(null)}
        />
      )}
      {formOpen && (
        <ListingForm
          kind={kind}
          onClose={(message) => {
            setFormOpen(false);
            if (message) {
              setToast(message);
              setTimeout(() => setToast(null), 3000);
            }
          }}
        />
      )}
    </div>
  );
}
