/** Параметры адреса (например, подставленный вопрос ?q=) — чтобы смена языка их не теряла. */
export function queryFromSearch(search: string): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(search));
}
