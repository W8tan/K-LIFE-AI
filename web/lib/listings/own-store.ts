import type { Listing, ListingKind } from "./types";

export const OWN_KEY = "klife.own.v1";

export type AddResult = { ok: true } | { ok: false; reason: "quota" | "unavailable" };

/**
 * Свои объявления в localStorage этого браузера (демо, без сервера).
 * Хранилище может быть недоступно или переполнено фото — тогда сообщаем, а не падаем.
 */
export function createOwnStore(getStorage: () => Storage = () => window.localStorage) {
  function storage(): Storage | null {
    try {
      return getStorage();
    } catch {
      return null;
    }
  }

  function readAll(): Listing[] {
    const s = storage();
    if (!s) return [];
    try {
      const parsed = JSON.parse(s.getItem(OWN_KEY) ?? "[]");
      return Array.isArray(parsed) ? (parsed as Listing[]) : [];
    } catch {
      return [];
    }
  }

  return {
    list(kind: ListingKind): Listing[] {
      return readAll()
        .filter((l) => l.kind === kind)
        .map((l) => ({ ...l, own: true }));
    },
    add(listing: Listing): AddResult {
      const s = storage();
      if (!s) return { ok: false, reason: "unavailable" };
      try {
        s.setItem(OWN_KEY, JSON.stringify([{ ...listing, own: true }, ...readAll()]));
        return { ok: true };
      } catch (error) {
        const quota = error instanceof DOMException && (error.name === "QuotaExceededError" || error.code === 22);
        return { ok: false, reason: quota ? "quota" : "unavailable" };
      }
    },
    remove(id: string): void {
      const s = storage();
      if (!s) return;
      try {
        s.setItem(OWN_KEY, JSON.stringify(readAll().filter((l) => l.id !== id)));
      } catch {
        /* удаление уменьшает данные — переполнения не бывает; иные ошибки не критичны */
      }
    },
  };
}
