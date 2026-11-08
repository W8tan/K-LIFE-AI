import type { Locale } from "@/i18n/routing";

/** Язык распознавания и озвучки для каждого языка интерфейса. */
export const SPEECH_LANG: Record<Locale, "ru-RU" | "ko-KR" | "en-US"> = { ru: "ru-RU", ko: "ko-KR", en: "en-US" };

/** Минимальный тип Web Speech API (в lib.dom его нет). */
export type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
};

type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/** Есть ли распознавание речи в браузере (Chrome, Edge, Safari). */
export function isSpeechSupported(): boolean {
  return recognitionCtor() !== undefined;
}

export function createRecognition(): Recognition | null {
  const Ctor = recognitionCtor();
  return Ctor ? new Ctor() : null;
}

/** Озвучить перевод на его языке (если в браузере есть синтез речи). */
export function speak(text: string, locale: Locale): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = SPEECH_LANG[locale];
  utterance.rate = 0.95;
  window.speechSynthesis.speak(utterance);
}
