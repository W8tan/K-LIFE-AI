"use client";

import { useMemo, useSyncExternalStore } from "react";
import { createOwnStore, OWN_KEY } from "./own-store";
import type { Listing, ListingKind } from "./types";

const EVENT = "klife-own-change";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT, callback);
  };
}

function snapshot(): string {
  try {
    return window.localStorage.getItem(OWN_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

/** Свои объявления раздела; на сервере — пусто (без расхождений при гидратации). */
export function useOwnListings(kind: ListingKind): Listing[] {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  return useMemo(() => createOwnStore(() => ({ getItem: () => raw }) as unknown as Storage).list(kind), [raw, kind]);
}

/** Сообщить подпискам, что свои объявления изменились. */
export function notifyOwnChange() {
  window.dispatchEvent(new Event(EVENT));
}
