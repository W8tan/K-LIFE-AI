"use client";

import { ArrowUp, RotateCcw, Sparkles } from "lucide-react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { AnswerBody } from "@/components/AnswerBody";
import { TopicIcon } from "@/components/TopicIcon";
import { Link } from "@/i18n/navigation";
import { historyForRequest, showExamples } from "@/lib/chat/history";
import { initialQuestion } from "@/lib/chat/query";
import { revealSteps } from "@/lib/chat/reveal";
import type { ChatAnswer, ChatErrorCode, ChatSource } from "@/lib/chat/types";
import { MAX_MESSAGE_LENGTH } from "@/lib/chat/types";

type Message =
  | { kind: "user"; text: string }
  | { kind: "answer"; text: string; sources: ChatSource[]; demo: boolean }
  | { kind: "error"; code: ChatErrorCode | "generic" };

const STAGES = ["search", "read", "write"] as const;
const STAGE_MS = 1500;
const REVEAL_MS = 2000;
const REVEAL_STEP_MS = 40;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function Chat() {
  const t = useTranslations("chat");
  const locale = useLocale();
  const [messages, setMessages] = useState<Message[]>([]);
  const searchParams = useSearchParams();
  // Вопрос из адреса (?q=…, например со страницы статьи) — только подставляется в поле.
  const [input, setInput] = useState(() => initialQuestion(searchParams.get("q")));
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false); // защита от двойного нажатия до перерисовки
  const [stage, setStage] = useState(0);
  const [reveal, setReveal] = useState<{ index: number; step: number } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const lastAnswerRef = useRef<HTMLDivElement>(null);
  const examples = t.raw("examples") as string[];

  // Этапы ожидания: поиск → чтение → ответ; последний держится до ответа.
  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), STAGE_MS);
    return () => clearInterval(timer);
  }, [busy]);

  const revealIndex = reveal?.index;
  const steps = useMemo(() => {
    if (revealIndex === undefined) return [];
    const m = messages[revealIndex];
    return m && m.kind === "answer" ? revealSteps(m.text, REVEAL_MS, REVEAL_STEP_MS) : [];
  }, [messages, revealIndex]);

  // Проявление ответа по шагам.
  useEffect(() => {
    if (!reveal || reveal.step >= steps.length - 1) return;
    const timer = setTimeout(() => setReveal({ index: reveal.index, step: reveal.step + 1 }), REVEAL_STEP_MS);
    return () => clearTimeout(timer);
  }, [reveal, steps.length]);

  useEffect(() => {
    // Новый ответ — показываем его начало (зрителям важнее первые строки); иначе — конец ленты.
    const list = listRef.current;
    const answer = lastAnswerRef.current;
    if (list && answer && messages.at(-1)?.kind === "answer" && !busy) {
      list.scrollTo({ top: answer.offsetTop - list.offsetTop - 8 });
    } else {
      endRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [messages, busy, reveal?.index]);

  async function send(raw: string) {
    const text = raw.trim();
    if (busyRef.current) return;
    if (!text) {
      setMessages((m) => [...m, { kind: "error", code: "empty" }]);
      return;
    }
    busyRef.current = true;
    setStage(0);
    setBusy(true);
    const history = historyForRequest(messages);
    setMessages((m) => [...m, { kind: "user", text }]);
    setInput("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, message: text, history }),
      });
      const data = (await response.json()) as ChatAnswer | { error: ChatErrorCode };
      if ("error" in data) {
        setMessages((m) => [...m, { kind: "error", code: data.error }]);
      } else {
        setMessages((m) => {
          const next: Message[] = [...m, { kind: "answer", text: data.answer, sources: data.sources, demo: data.mode === "fallback" }];
          setReveal(prefersReducedMotion() ? null : { index: next.length - 1, step: 0 });
          return next;
        });
      }
    } catch {
      setMessages((m) => [...m, { kind: "error", code: "generic" }]);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void send(input);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send(input);
    }
  }

  function reset() {
    setMessages([]);
    setReveal(null);
    setInput("");
  }

  const errorText = (code: ChatErrorCode | "generic") => (code === "invalid" ? t("errors.generic") : t(`errors.${code}`));

  return (
    <section aria-labelledby="chat-heading" className="rounded-3xl border border-line bg-white p-5 shadow-xl shadow-brand/5 lg:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="chat-heading" className="flex items-center gap-2 text-xl font-bold text-ink">
          <Sparkles size={20} className="text-accent" aria-hidden />
          {t("heading")}
        </h2>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={reset}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.85rem] font-medium text-muted hover:bg-tint hover:text-brand disabled:opacity-50"
          >
            <RotateCcw size={14} aria-hidden />
            {t("reset")}
          </button>
        )}
      </div>

      <div ref={listRef} aria-live="polite" className="mt-4 max-h-[60vh] space-y-4 overflow-y-auto">
        {messages.map((m, i) => {
          if (m.kind === "user") {
            return (
              <p key={i} className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-white">
                {m.text}
              </p>
            );
          }
          if (m.kind === "error") {
            return (
              <p key={i} role="alert" className="w-fit max-w-[85%] rounded-2xl bg-red-50 px-4 py-2.5 text-red-900">
                {errorText(m.code)}
              </p>
            );
          }
          const revealing = reveal?.index === i && reveal.step < steps.length - 1;
          const shown = revealing ? steps[reveal!.step] : m.text;
          return (
            <div key={i} ref={i === messages.length - 1 ? lastAnswerRef : undefined} className="flex max-w-[95%] gap-3">
              <Image src="/logo.png" alt="" width={28} height={28} className="mt-1 h-7 w-7 shrink-0" />
              <div className="min-w-0 rounded-2xl rounded-tl-md border border-line bg-page px-4 py-3">
                {m.demo && (
                  <span className="mb-2 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900">
                    {t("demoBadge")}
                  </span>
                )}
                <AnswerBody text={shown} />
                {!revealing && m.sources.length > 0 && (
                  <div className="mt-3 border-t border-line pt-3">
                    <p className="mb-2 text-[0.8rem] font-medium text-subtle">{t("sourcesLabel")}</p>
                    <div className="flex flex-wrap gap-2">
                      {m.sources.map((s) => (
                        <Link
                          key={s.slug}
                          href={`/topics/${s.slug}`}
                          className="inline-flex items-center gap-2 rounded-xl border border-line bg-white py-1.5 pl-1.5 pr-3 text-[0.85rem] font-medium text-ink hover:border-brand/40 hover:text-brand"
                        >
                          <TopicIcon slug={s.slug} size="sm" />
                          {s.title}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {busy && (
          <div className="flex items-center gap-3 text-muted" role="status">
            <Image src="/logo.png" alt="" width={28} height={28} className="h-7 w-7 animate-pulse" />
            <span className="font-medium">{t(`stages.${STAGES[stage]}`)}</span>
            <span className="flex gap-1" aria-hidden>
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent [animation-delay:-0.3s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent [animation-delay:-0.15s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent" />
            </span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {showExamples(messages) && !busy && (
        <div className="mt-1 flex flex-wrap gap-2">
          {examples.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void send(q)}
              disabled={busy}
              className="rounded-xl border border-tint-strong bg-tint px-3 py-2 text-left text-[0.85rem] leading-snug text-brand-dark transition hover:border-brand/40 hover:bg-tint-strong disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={onSubmit} className="mt-4">
        <div className="flex items-end gap-2 rounded-2xl border border-line bg-white p-2 focus-within:border-brand/60 focus-within:ring-2 focus-within:ring-tint-strong">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            maxLength={MAX_MESSAGE_LENGTH}
            rows={2}
            disabled={busy}
            placeholder={t("placeholder")}
            aria-label={t("placeholder")}
            className="min-w-0 flex-1 resize-none bg-transparent px-2 py-1.5 outline-none placeholder:text-subtle"
          />
          <button
            type="submit"
            disabled={busy}
            aria-label={t("send")}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white transition hover:bg-brand-dark disabled:opacity-50"
          >
            <ArrowUp size={20} aria-hidden />
          </button>
        </div>
        <p className="mt-2 text-[0.75rem] text-subtle">{t("privacy")}</p>
      </form>
    </section>
  );
}
