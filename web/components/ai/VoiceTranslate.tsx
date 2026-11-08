"use client";

import { ArrowLeftRight, Mic, Send, Square, Volume2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { locales, type Locale } from "@/i18n/routing";
import { createRecognition, isSpeechSupported, speak, SPEECH_LANG, type Recognition } from "@/lib/translate/speech";

const ERRORS = ["rateLimit", "unavailable", "tooLong"];
const noop = () => () => {};

/** Голосовой перевод: распознавание в браузере → перевод на сервере → озвучка. */
export function VoiceTranslate() {
  const t = useTranslations("voice");
  const locale = useLocale() as Locale;
  const supported = useSyncExternalStore(noop, isSpeechSupported, () => false);
  const [from, setFrom] = useState<Locale>(locale === "ko" ? "ko" : locale);
  const [to, setTo] = useState<Locale>(locale === "ko" ? "en" : "ko");
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [typed, setTyped] = useState("");
  const [translation, setTranslation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognition = useRef<Recognition | null>(null);

  useEffect(() => () => recognition.current?.stop(), []);

  async function translate(text: string) {
    if (!text.trim()) return;
    setBusy(true);
    setError(null);
    setTranslation("");
    try {
      const response = await fetch("/api/translate-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from, to, text }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && typeof data.translation === "string") {
        setTranslation(data.translation);
        speak(data.translation, to);
      } else setError(ERRORS.includes(data.error) ? data.error : "generic");
    } catch {
      setError("generic");
    } finally {
      setBusy(false);
    }
  }

  function listen() {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const r = createRecognition();
    if (!r) return;
    r.lang = SPEECH_LANG[from];
    r.interimResults = true;
    r.continuous = false;
    let finalText = "";
    r.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interim += result[0].transcript;
      }
      setHeard(finalText + interim);
    };
    r.onerror = (event) => setError(event.error === "not-allowed" || event.error === "audio-capture" ? "noMic" : event.error === "no-speech" ? "noSpeech" : "generic");
    r.onend = () => {
      setListening(false);
      if (finalText.trim()) void translate(finalText);
    };
    recognition.current = r;
    setHeard("");
    setTranslation("");
    setError(null);
    setListening(true);
    r.start();
  }

  function swap() {
    setFrom(to);
    setTo(from);
    setHeard(translation);
    setTranslation("");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setHeard(typed.trim());
    void translate(typed);
  }

  const langSelect = (value: Locale, onChange: (l: Locale) => void, other: Locale, label: string) => (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as Locale)}
      className="min-w-0 flex-1 rounded-xl border border-line bg-white px-2 py-2 text-center text-[0.9rem] font-bold text-ink"
    >
      {locales.map((l) => (
        <option key={l} value={l} disabled={l === other}>
          {t(`lang.${l}`)}
        </option>
      ))}
    </select>
  );

  return (
    <div className="space-y-4 pt-2">
      <p className="text-[0.9rem] leading-relaxed text-muted">{t("intro")}</p>

      <div className="flex items-center gap-2">
        {langSelect(from, setFrom, to, t("lang." + from))}
        <button type="button" onClick={swap} aria-label={t("swap")} className="rounded-full bg-tint p-2.5 text-brand-dark ring-1 ring-tint-strong active:rotate-180 transition">
          <ArrowLeftRight size={18} aria-hidden />
        </button>
        {langSelect(to, setTo, from, t("lang." + to))}
      </div>

      {supported ? (
        <div className="flex flex-col items-center gap-2 py-2">
          <button
            type="button"
            onClick={listen}
            disabled={busy}
            aria-label={listening ? t("stop") : t("tap")}
            className={`relative flex h-24 w-24 items-center justify-center rounded-full text-white shadow-lg transition active:scale-95 disabled:opacity-50 ${
              listening ? "bg-red-500 shadow-red-500/30" : "bg-gradient-to-br from-brand to-accent shadow-brand/30"
            }`}
          >
            {listening && <span className="absolute inset-0 animate-ping rounded-full bg-red-400/40" aria-hidden />}
            {listening ? <Square size={30} aria-hidden /> : <Mic size={36} aria-hidden />}
          </button>
          <span className="text-[0.85rem] font-medium text-muted">{listening ? t("listening") : t("tap")}</span>
        </div>
      ) : (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-[0.8rem] text-amber-900 ring-1 ring-amber-200">{t("unsupported")}</p>
      )}

      {heard && <p className="rounded-2xl bg-white px-4 py-3 text-[0.95rem] text-ink ring-1 ring-line">{heard}</p>}

      {busy && (
        <p role="status" className="text-center text-[0.85rem] font-medium text-brand-dark">
          {t("translating")}
        </p>
      )}

      {translation && (
        <div className="rounded-2xl bg-gradient-to-br from-brand to-brand-dark p-4 text-white shadow-md">
          <p lang={to} className="text-2xl font-bold leading-snug">
            {translation}
          </p>
          <button type="button" onClick={() => speak(translation, to)} className="mt-3 flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-[0.8rem] font-bold">
            <Volume2 size={16} aria-hidden />
            {t("speakAgain")}
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-[0.85rem] text-red-900 ring-1 ring-red-200">
          {t(`errors.${error}`)}
        </p>
      )}

      <form onSubmit={submit} className="flex items-center gap-2 rounded-2xl border border-line bg-white p-1.5 pl-3">
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          maxLength={1000}
          placeholder={t("typeHere")}
          lang={from}
          className="min-w-0 flex-1 bg-transparent text-[0.9rem] outline-none placeholder:text-subtle"
        />
        <button type="submit" disabled={busy || !typed.trim()} aria-label={t("translate")} className="rounded-xl bg-brand p-2 text-white disabled:opacity-40">
          <Send size={18} aria-hidden />
        </button>
      </form>
    </div>
  );
}
