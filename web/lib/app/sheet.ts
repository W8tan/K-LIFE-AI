import { useEffect, useRef } from "react";

/** Введено ли в форму хоть что-то (пробелы не считаются) — тогда случайный тап мимо её не закрывает. */
export function isFormDirty(fields: Record<string, string | undefined>): boolean {
  return Object.values(fields).some((value) => (value ?? "").trim().length > 0);
}

/** Обработчик клавиш: Escape — закрыть. */
export function closeOnEscape(onClose: () => void) {
  return (event: { key: string }) => {
    if (event.key === "Escape") onClose();
  };
}

/** Закрывает нижнее окно по Escape, пока оно открыто. */
export function useEscape(onClose: () => void) {
  const latest = useRef(onClose);
  useEffect(() => {
    latest.current = onClose;
  });
  useEffect(() => {
    const handler = closeOnEscape(() => latest.current());
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
}
