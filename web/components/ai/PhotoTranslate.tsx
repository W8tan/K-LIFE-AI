"use client";

import { Camera, ChevronRight, ImageUp, Lock, RotateCcw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { TopicIcon } from "@/components/TopicIcon";
import { Link } from "@/i18n/navigation";
import { resizeImage } from "@/lib/listings/image";
import type { ImageResult } from "@/lib/translate/parse";
import { sampleError } from "@/lib/translate/sample";

const SAMPLES = ["rent-notice", "bank-sms", "nhis-bill"] as const;
const STAGES = ["read", "translate", "explain"] as const;
const ERRORS = ["type", "tooLarge", "invalid", "rateLimit", "unavailable", "unparsable", "sample"];

type State =
  | { kind: "idle" }
  | { kind: "loading"; preview: string }
  | { kind: "done"; preview: string; result: ImageResult }
  | { kind: "error"; preview?: string; code: string };

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Перевод документа по фото: камера, галерея или пример; ответ — перевод, суть, что делать, факты. */
export function PhotoTranslate({ topics }: { topics: { slug: string; title: string }[] }) {
  const t = useTranslations("photo");
  const locale = useLocale();
  const [state, setState] = useState<State>({ kind: "idle" });
  const [stage, setStage] = useState(0);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const loading = state.kind === "loading";

  useEffect(() => {
    if (!loading) return;
    const timer = setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 2500);
    return () => clearInterval(timer);
  }, [loading]);

  async function translate(image: string) {
    setStage(0);
    setState({ kind: "loading", preview: image });
    try {
      const response = await fetch("/api/translate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, image }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && typeof data.translation === "string") setState({ kind: "done", preview: image, result: data as ImageResult });
      else setState({ kind: "error", preview: image, code: ERRORS.includes(data.error) ? data.error : "generic" });
    } catch {
      setState({ kind: "error", preview: image, code: "generic" });
    }
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    try {
      await translate(await resizeImage(file, 1600, 0.85));
    } catch {
      setState({ kind: "error", code: "invalid" });
    }
  }

  async function onSample(id: string) {
    try {
      const response = await fetch(`/samples/${id}`);
      const failed = sampleError(response.ok, response.headers.get("content-type") ?? "");
      if (failed) {
        setState({ kind: "error", code: failed });
        return;
      }
      await translate(await readAsDataUrl(await response.blob()));
    } catch {
      setState({ kind: "error", code: "sample" });
    }
  }

  const topic = state.kind === "done" && state.result.topic ? topics.find((x) => x.slug === state.result.topic) : undefined;
  const reset = () => setState({ kind: "idle" });

  return (
    <div className="space-y-3 pt-2">
      {state.kind === "idle" && (
        <>
          <p className="text-[0.9rem] leading-relaxed text-muted">{t("intro")}</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => cameraRef.current?.click()} className="flex flex-col items-center gap-1.5 rounded-2xl bg-brand py-4 font-bold text-white active:scale-[0.98]">
              <Camera size={24} aria-hidden />
              {t("take")}
            </button>
            <button type="button" onClick={() => galleryRef.current?.click()} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white py-4 font-bold text-brand-dark ring-1 ring-line active:scale-[0.98]">
              <ImageUp size={24} aria-hidden />
              {t("choose")}
            </button>
          </div>
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} onChange={(e) => void onFile(e.target.files?.[0])} />
          <input ref={galleryRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={(e) => void onFile(e.target.files?.[0])} />
          <p className="flex items-start gap-2 rounded-xl bg-tint px-3 py-2 text-[0.8rem] text-brand-dark">
            <Lock size={14} className="mt-0.5 shrink-0" aria-hidden />
            {t("privacy")}
          </p>
          <p className="pt-1 text-[0.8rem] font-medium text-subtle">{t("samplesLabel")}</p>
          <div className="grid grid-cols-3 gap-2">
            {SAMPLES.map((id) => (
              <button key={id} type="button" onClick={() => void onSample(id)} className="overflow-hidden rounded-xl bg-white text-[0.75rem] font-medium text-ink ring-1 ring-line active:scale-[0.98]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/samples/${id}`} alt="" className="h-24 w-full object-cover object-top" />
                <span className="block px-1.5 py-1.5 leading-tight">{t(`sample.${id}`)}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {state.kind !== "idle" && state.preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={state.preview} alt="" className={`max-h-48 w-full rounded-2xl object-cover object-top ring-1 ring-line ${loading ? "animate-pulse" : ""}`} />
      )}

      {loading && (
        <p role="status" className="flex items-center justify-center gap-2 py-2 text-[0.9rem] font-medium text-brand-dark">
          <span className="h-2 w-2 animate-ping rounded-full bg-brand" aria-hidden />
          {t(`stages.${STAGES[stage]}`)}
        </p>
      )}

      {state.kind === "error" && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-[0.85rem] text-red-900 ring-1 ring-red-200">
          {t(`errors.${state.code}`)}
        </p>
      )}

      {state.kind === "done" && (
        <div className="space-y-3">
          {state.result.summary && (
            <section className="rounded-2xl bg-white p-3.5 ring-1 ring-line">
              <h3 className="text-[0.75rem] font-bold uppercase tracking-wide text-subtle">{t("summary")}</h3>
              <p className="mt-1 text-[0.95rem] font-medium leading-relaxed text-ink">{state.result.summary}</p>
            </section>
          )}
          {state.result.actions.length > 0 && (
            <section className="rounded-2xl bg-amber-50 p-3.5 ring-1 ring-amber-200">
              <h3 className="text-[0.75rem] font-bold uppercase tracking-wide text-amber-900">{t("actions")}</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[0.9rem] text-amber-950">
                {state.result.actions.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </section>
          )}
          {state.result.keyFacts.length > 0 && (
            <section className="rounded-2xl bg-white p-3.5 ring-1 ring-line">
              <h3 className="text-[0.75rem] font-bold uppercase tracking-wide text-subtle">{t("keyFacts")}</h3>
              <dl className="mt-1">
                {state.result.keyFacts.map((f) => (
                  <div key={f.label + f.value} className="flex justify-between gap-3 border-b border-line py-1.5 text-[0.85rem] last:border-0">
                    <dt className="text-subtle">{f.label}</dt>
                    <dd className="text-right font-bold text-ink">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          <section className="rounded-2xl bg-white p-3.5 ring-1 ring-line">
            <h3 className="text-[0.75rem] font-bold uppercase tracking-wide text-subtle">{t("translation")}</h3>
            {state.result.sourceLanguage && <p className="text-[0.75rem] text-subtle">{t("from", { lang: state.result.sourceLanguage })}</p>}
            <p className="mt-1.5 whitespace-pre-wrap text-[0.9rem] leading-relaxed text-ink">{state.result.translation}</p>
          </section>
          {topic && (
            <Link href={`/topics/${topic.slug}`} className="flex items-center gap-3 rounded-2xl bg-tint p-3 ring-1 ring-tint-strong">
              <TopicIcon slug={topic.slug} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block text-[0.7rem] text-subtle">{t("readMore")}</span>
                <span className="block font-bold text-ink">{topic.title}</span>
              </span>
              <ChevronRight size={18} className="text-brand" aria-hidden />
            </Link>
          )}
        </div>
      )}

      {(state.kind === "done" || state.kind === "error") && (
        <button type="button" onClick={reset} className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3 font-bold text-brand-dark ring-1 ring-line">
          <RotateCcw size={16} aria-hidden />
          {t("another")}
        </button>
      )}
    </div>
  );
}
