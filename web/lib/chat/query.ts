import { MAX_MESSAGE_LENGTH } from "./types";

/**
 * Вопрос из адреса (?q=…) для подстановки в поле чата: первое значение, без пробелов по краям,
 * не длиннее предела вопроса. Используется только как значение поля ввода — не как HTML.
 */
export function initialQuestion(q: string | string[] | null | undefined): string {
  const value = Array.isArray(q) ? q[0] : q;
  return (value ?? "").trim().slice(0, MAX_MESSAGE_LENGTH);
}
