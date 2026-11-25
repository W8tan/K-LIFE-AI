"use client";

import { ImagePlus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { isFormDirty, useEscape } from "@/lib/app/sheet";
import { resizeImage } from "@/lib/listings/image";
import { CITIES } from "@/lib/listings/load";
import { createOwnStore } from "@/lib/listings/own-store";
import type { Listing, ListingKind, Price } from "@/lib/listings/types";
import { notifyOwnChange } from "@/lib/listings/use-own";

const DEFAULT_UNIT: Record<ListingKind, Price["unit"]> = { job: "hour", rent: "month", used: "once" };

/** Размещение своего объявления (сохраняется только в этом браузере). */
export function ListingForm({ kind, onClose }: { kind: ListingKind; onClose: (message?: string) => void }) {
  const t = useTranslations("listings.form");
  const tc = useTranslations("cities");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [unit, setUnit] = useState<Price["unit"]>(DEFAULT_UNIT[kind]);
  const [city, setCity] = useState<string>("seoul");
  const [district, setDistrict] = useState("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  // Тап мимо формы и Escape закрывают её, только если ничего не введено — иначе введённое не теряется.
  const dirty = isFormDirty({ title, amount, district, description, photo });
  const closeIfEmpty = () => {
    if (!dirty) onClose();
  };
  useEscape(closeIfEmpty);

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    try {
      setPhoto(await resizeImage(file));
    } catch {
      setError(t("photoError"));
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !district.trim()) {
      setError(t("required"));
      return;
    }
    const value = Math.max(0, Number(amount) || 0);
    const listing: Listing = {
      id: `own-${Date.now()}`,
      kind,
      createdAt: new Date().toISOString(),
      title: title.trim(),
      description: description.trim(),
      city,
      district: district.trim(),
      price: { amount: value, unit },
      ...(kind === "rent" ? { rent: { type: unit === "month" ? ("wolse" as const) : ("share" as const) } } : {}),
      ...(kind === "used" ? { used: { condition: "used" as const, free: value === 0 } } : {}),
      ...(photo ? { photo } : {}),
    };
    const result = createOwnStore().add(listing);
    if (result.ok) {
      notifyOwnChange();
      onClose(t("saved"));
    } else {
      setError(t(result.reason));
    }
  }

  const field = "w-full rounded-xl border border-line bg-white px-3 py-2 text-[0.9rem] outline-none focus:border-brand/60";

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-end bg-ink/40" onClick={closeIfEmpty}>
      <form
        role="dialog"
        aria-modal="true"
        aria-label={t("title")}
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92%] space-y-3 overflow-y-auto rounded-t-3xl bg-white p-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">{t("title")}</h2>
          <button type="button" onClick={() => onClose()} aria-label={t("cancel")} className="rounded-full p-1.5 hover:bg-tint">
            <X size={18} aria-hidden />
          </button>
        </div>

        <label className="block text-[0.8rem] font-medium text-muted">
          {t("name")}
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} className={`${field} mt-1`} />
        </label>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <label className="block text-[0.8rem] font-medium text-muted">
            {t("price")}
            <input value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className={`${field} mt-1`} />
          </label>
          <label className="block text-[0.8rem] font-medium text-muted">
            {t("unit")}
            <select value={unit} onChange={(e) => setUnit(e.target.value as Price["unit"])} className={`${field} mt-1`}>
              <option value="hour">{t("unitHour")}</option>
              <option value="month">{t("unitMonth")}</option>
              <option value="once">{t("unitOnce")}</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-[0.8rem] font-medium text-muted">
            {t("city")}
            <select value={city} onChange={(e) => setCity(e.target.value)} className={`${field} mt-1`}>
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {tc(c)}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-[0.8rem] font-medium text-muted">
            {t("district")}
            <input value={district} onChange={(e) => setDistrict(e.target.value)} maxLength={40} className={`${field} mt-1`} />
          </label>
        </div>
        <label className="block text-[0.8rem] font-medium text-muted">
          {t("description")}
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={600} rows={3} className={`${field} mt-1 resize-none`} />
        </label>

        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-line p-3 text-[0.85rem] text-muted">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" className="h-14 w-14 rounded-lg object-cover" />
          ) : (
            <ImagePlus size={22} className="text-brand" aria-hidden />
          )}
          {t("addPhoto")}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => void onPhoto(e.target.files?.[0])} />
        </label>

        {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-[0.8rem] text-red-900">{error}</p>}

        <button type="submit" className="w-full rounded-xl bg-brand py-3 font-bold text-white active:scale-[0.99]">
          {t("save")}
        </button>
      </form>
    </div>
  );
}
