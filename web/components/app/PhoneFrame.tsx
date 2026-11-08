"use client";

import Image from "next/image";
import { useLocale } from "next-intl";
import QRCode from "qrcode";
import { useEffect, useState, type ReactNode } from "react";

type Props = { title: string; subtitle: string; tryOnPhone: string; disclaimer: string; children: ReactNode };

/**
 * «Телефон на экране» (вариант A): на ширине ≥ 1024 px приложение в рамке телефона по центру,
 * слева название, справа QR-код; уже — приложение во весь экран.
 */
export function PhoneFrame({ title, subtitle, tryOnPhone, disclaimer, children }: Props) {
  const locale = useLocale();
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(`${window.location.origin}/${locale}`, { margin: 1, width: 360, color: { dark: "#0f172a", light: "#ffffff" } })
      .then((url) => alive && setQr(url))
      .catch(() => alive && setQr(null));
    return () => {
      alive = false;
    };
  }, [locale]);

  return (
    <div className="lg:flex lg:min-h-dvh lg:items-center lg:justify-center lg:gap-14 lg:px-8 lg:py-6">
      <aside className="hidden w-[300px] lg:block">
        <Image src="/logo.png" alt="" width={72} height={72} priority />
        <h1 className="mt-5 text-[44px] font-bold leading-tight text-ink">{title}</h1>
        <p className="mt-3 text-lg leading-relaxed text-muted">{subtitle}</p>
        <p className="mt-8 text-[0.75rem] leading-relaxed text-subtle">{disclaimer}</p>
      </aside>

      <div className="relative flex h-dvh flex-col bg-page lg:h-[min(820px,calc(100dvh-48px))] lg:w-[400px] lg:overflow-hidden lg:rounded-[44px] lg:border-[10px] lg:border-ink lg:shadow-2xl lg:shadow-brand/20">
        {children}
      </div>

      <aside className="hidden w-[300px] text-center lg:block">
        <div className="mx-auto w-[220px] rounded-3xl bg-white p-4 shadow-xl shadow-brand/10 ring-1 ring-line">
          {qr ? <Image src={qr} alt="" width={188} height={188} unoptimized className="mx-auto" /> : <div className="h-[188px]" />}
        </div>
        <p className="mt-4 text-lg font-bold text-ink">{tryOnPhone}</p>
      </aside>
    </div>
  );
}
