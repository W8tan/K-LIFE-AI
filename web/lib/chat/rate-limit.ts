/** Скользящее окно: не больше `limit` запросов за `windowMs` на ключ (в памяти процесса). */
export function createRateLimiter(limit = 10, windowMs = 60_000, now: () => number = Date.now) {
  const hits = new Map<string, number[]>();
  let lastSweep = now();

  /** Раз в окно забываем адреса без запросов за всё окно — иначе память растёт с каждым посетителем. */
  function sweep(t: number) {
    if (t - lastSweep < windowMs) return;
    lastSweep = t;
    for (const [key, times] of hits) {
      if (t - times[times.length - 1] >= windowMs) hits.delete(key);
    }
  }

  return {
    check(key: string): boolean {
      const t = now();
      sweep(t);
      const recent = (hits.get(key) ?? []).filter((at) => t - at < windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        return false;
      }
      recent.push(t);
      hits.set(key, recent);
      return true;
    },
    /** Сколько адресов сейчас в памяти (для тестов и диагностики). */
    size(): number {
      return hits.size;
    },
  };
}

/**
 * Ключ клиента для лимита: первый IP из x-forwarded-for, затем x-real-ip, иначе "local".
 * На localhost заголовки может подделать сам клиент — для локального демо это не важно;
 * на хостинге (Vercel) их выставляет платформа.
 */
export function clientKey(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "local";
}
