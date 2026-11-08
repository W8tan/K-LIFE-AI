import { MAX_HISTORY, MAX_HISTORY_TURN_LENGTH, type ChatTurn } from "./types";

/** Элемент ленты чата, как его видит история (без лишних полей интерфейса). */
export type HistoryItem = { kind: "user"; text: string } | { kind: "answer"; text: string; demo: boolean } | { kind: "error" };

/**
 * История для следующего запроса: только завершённые пары «вопрос → ответ модели».
 * Вопросы, закончившиеся ошибкой, и ответы демо-режима не отправляются — так реплики
 * всегда чередуются и начинаются с пользователя. Слишком длинные реплики обрезаются
 * до серверного предела, чтобы следующий запрос не отклонялся.
 */
export function historyForRequest(items: HistoryItem[]): ChatTurn[] {
  const pairs: [ChatTurn, ChatTurn][] = [];
  for (let i = 0; i + 1 < items.length; i++) {
    const question = items[i];
    const answer = items[i + 1];
    if (question.kind === "user" && answer.kind === "answer" && !answer.demo) {
      pairs.push([
        { role: "user", text: question.text.slice(0, MAX_HISTORY_TURN_LENGTH) },
        { role: "model", text: answer.text.slice(0, MAX_HISTORY_TURN_LENGTH) },
      ]);
      i++;
    }
  }
  return pairs.slice(-Math.floor(MAX_HISTORY / 2)).flat();
}

/** Кнопки-примеры видны, пока в диалоге нет ни одного вопроса (ошибка пустого ввода их не прячет). */
export function showExamples(items: HistoryItem[]): boolean {
  return !items.some((item) => item.kind === "user");
}
