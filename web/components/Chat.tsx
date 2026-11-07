"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link } from "@/i18n/navigation";
import type { ChatAnswer, ChatErrorCode, ChatSource, ChatTurn } from "@/lib/chat/types";
import { MAX_HISTORY, MAX_MESSAGE_LENGTH } from "@/lib/chat/types";

type Message =
  | { kind: "user"; text: string }
  | { kind: "answer"; text: string; sources: ChatSource[]; demo: boolean }
  | { kind: "error"; code: ChatErrorCode | "generic" };

/** Последние MAX_HISTORY реплик диалога для уточняющих вопросов (ошибки не отправляются). */
function historyOf(messages: Message[]): ChatTurn[] {
  const turns: ChatTurn[] = [];
  for (const m of messages) {
    if (m.kind === "user") turns.push({ role: "user", text: m.text });
    if (m.kind === "answer") turns.push({ role: "model", text: m.text });
  }
  return turns.slice(-MAX_HISTORY);
}

export function Chat() {
  const t = useTranslations("chat");
  const locale = useLocale();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages, busy]);

  async function send(event?: FormEvent) {
    event?.preventDefault();
    const text = input.trim();
    if (busy) return;
    if (!text) {
      setMessages((m) => [...m, { kind: "error", code: "empty" }]);
      return;
    }
    const history = historyOf(messages);
    setMessages((m) => [...m, { kind: "user", text }]);
    setInput("");
    setBusy(true);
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
        setMessages((m) => [...m, { kind: "answer", text: data.answer, sources: data.sources, demo: data.mode === "fallback" }]);
      }
    } catch {
      setMessages((m) => [...m, { kind: "error", code: "generic" }]);
    } finally {
      setBusy(false);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  }

  const errorText = (code: ChatErrorCode | "generic") =>
    code === "invalid" ? t("errors.generic") : t(`errors.${code}`);

  return (
    <section aria-labelledby="chat-heading" className="rounded-2xl border border-black/10 p-4 dark:border-white/15">
      <h2 id="chat-heading" className="text-xl font-semibold">
        {t("heading")}
      </h2>

      <div aria-live="polite" className="mt-3 space-y-3">
        {messages.map((m, i) => {
          if (m.kind === "user") {
            return (
              <p key={i} className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-2xl bg-teal-700 px-3 py-2 text-white">
                {m.text}
              </p>
            );
          }
          if (m.kind === "error") {
            return (
              <p key={i} role="alert" className="w-fit max-w-[85%] rounded-2xl bg-red-50 px-3 py-2 text-red-900 dark:bg-red-950 dark:text-red-100">
                {errorText(m.code)}
              </p>
            );
          }
          return (
            <div key={i} className="w-fit max-w-[85%] rounded-2xl bg-black/5 px-3 py-2 dark:bg-white/10">
              {m.demo && (
                <span className="mb-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900 dark:bg-amber-900 dark:text-amber-100">
                  {t("demoBadge")}
                </span>
              )}
              <p className="whitespace-pre-wrap">{m.text}</p>
              {m.sources.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-black/60 dark:text-white/60">{t("sourcesLabel")}</span>
                  {m.sources.map((s) => (
                    <Link
                      key={s.slug}
                      href={`/topics/${s.slug}`}
                      className="rounded-full border border-teal-700/40 px-2 py-0.5 text-teal-800 hover:bg-teal-50 dark:text-teal-200 dark:hover:bg-teal-950"
                    >
                      {s.title}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        {busy && <p className="text-sm text-black/60 dark:text-white/60">{t("typing")}</p>}
        <div ref={endRef} />
      </div>

      <form onSubmit={send} className="mt-4">
        <p className="mb-2 text-xs text-black/60 dark:text-white/60">{t("privacy")}</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            maxLength={MAX_MESSAGE_LENGTH}
            rows={2}
            placeholder={t("placeholder")}
            aria-label={t("placeholder")}
            className="min-w-0 flex-1 resize-y rounded-xl border border-black/20 bg-transparent px-3 py-2 dark:border-white/25"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {t("send")}
          </button>
        </div>
      </form>
    </section>
  );
}
