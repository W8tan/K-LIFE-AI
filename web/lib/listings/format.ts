import type { Price } from "./types";

export type PriceLabels = { perHour: string; perMonth: string; deposit: string; free: string };

function won(amount: number, locale: string): string {
  // Неразрывные пробелы-разделители Intl (ru) заменяем обычными — одинаково в браузере и тестах.
  return `${new Intl.NumberFormat(locale).format(amount).replace(/[  ]/g, " ")} ₩`;
}

/** Цена объявления: «11 000 ₩/ч», «500 000 ₩/мес · залог 5 000 000 ₩», «Даром». */
export function formatPrice(price: Price, locale: string, labels: PriceLabels): string {
  const deposit = price.deposit ? `${labels.deposit} ${won(price.deposit, locale)}` : "";
  if (price.unit === "deposit") return deposit;
  if (price.amount === 0 && price.unit === "once") return labels.free;
  if (price.amount === null) return deposit;
  const suffix = price.unit === "hour" ? labels.perHour : price.unit === "month" ? labels.perMonth : "";
  const main = suffix ? `${won(price.amount, locale).replace(" ₩", "")} ${suffix}` : won(price.amount, locale);
  return deposit ? `${main} · ${deposit}` : main;
}
