"use client";

import { MapPin, Sparkles, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ListingArt } from "@/components/listings/ListingArt";
import { Link } from "@/i18n/navigation";
import { useEscape } from "@/lib/app/sheet";
import { createOwnStore } from "@/lib/listings/own-store";
import type { Listing } from "@/lib/listings/types";
import { notifyOwnChange } from "@/lib/listings/use-own";

type Props = { listing: Listing; priceText: string; cityName: string; onClose: () => void };

/** Подробно об объявлении — нижний лист внутри «телефона». */
export function ListingDetail({ listing, priceText, cityName, onClose }: Props) {
  const t = useTranslations("listings");
  const [notice, setNotice] = useState(false);
  useEscape(onClose);
  const askKey = listing.kind === "job" ? "askAiJob" : listing.kind === "rent" ? "askAiRent" : null;

  const row = (label: string, value?: string | number) =>
    value ? (
      <div className="flex justify-between gap-3 border-b border-line py-2 text-[0.85rem]">
        <span className="text-subtle">{label}</span>
        <span className="text-right font-medium text-ink">{value}</span>
      </div>
    ) : null;

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-end bg-ink/40" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={listing.title} className="max-h-[88%] overflow-y-auto rounded-t-3xl bg-white" onClick={(e) => e.stopPropagation()}>
        <div className="relative">
          <ListingArt listing={listing} className="h-44 w-full" />
          <button type="button" onClick={onClose} aria-label={t("close")} className="absolute right-3 top-3 rounded-full bg-white/90 p-1.5 shadow">
            <X size={18} aria-hidden />
          </button>
        </div>
        <div className="space-y-3 p-4">
          <div>
            <h2 className="text-xl font-bold leading-snug text-ink">{listing.title}</h2>
            <p className="mt-1 flex items-center gap-1 text-[0.8rem] text-subtle">
              <MapPin size={13} aria-hidden />
              {cityName} · {listing.district}
            </p>
            <p className="mt-2 text-lg font-bold text-brand">{priceText}</p>
          </div>
          {listing.description && <p className="whitespace-pre-wrap text-[0.9rem] leading-relaxed text-ink">{listing.description}</p>}
          <div>
            {listing.job && row(t("visas"), listing.job.visas.map((v) => (v === "F" ? "F-*" : v)).join(", "))}
            {listing.job && row(t("schedule"), listing.job.schedule)}
            {listing.job && row(t("employer"), listing.job.employer)}
            {listing.rent && row(t("typeLabel"), t(`type.${listing.rent.type}`))}
            {listing.rent?.areaM2 && row(t("area"), `${listing.rent.areaM2} m²`)}
            {listing.rent?.station && row(t("station"), listing.rent.station)}
            {listing.used && row(t("conditionLabel"), t(`condition.${listing.used.condition}`))}
          </div>

          {notice && <p role="status" className="rounded-xl bg-amber-50 px-3 py-2 text-[0.8rem] text-amber-900 ring-1 ring-amber-200">{t("demoNotice")}</p>}

          <div className="grid gap-2">
            {!listing.own && (
              <button type="button" onClick={() => setNotice(true)} className="rounded-xl bg-brand py-3 font-bold text-white active:scale-[0.99]">
                {t(listing.kind === "job" ? "contactJob" : "contactOther")}
              </button>
            )}
            {askKey && (
              <Link
                href={{ pathname: "/ai", query: { q: t(askKey, { title: listing.title }) } }}
                className="flex items-center justify-center gap-2 rounded-xl bg-tint py-3 font-bold text-brand-dark ring-1 ring-tint-strong"
              >
                <Sparkles size={18} aria-hidden />
                {t("askAi")}
              </Link>
            )}
            {listing.own && (
              <button
                type="button"
                onClick={() => {
                  createOwnStore().remove(listing.id);
                  notifyOwnChange();
                  onClose();
                }}
                className="flex items-center justify-center gap-2 rounded-xl py-3 font-bold text-red-700 ring-1 ring-red-200"
              >
                <Trash2 size={18} aria-hidden />
                {t("delete")}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
