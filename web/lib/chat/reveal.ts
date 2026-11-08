/**
 * Шаги «проявления» ответа: префиксы текста по словам (переводы строк сохраняются).
 * Шагов не больше maxMs / stepMs — длинный ответ проявляется крупнее, но за то же время.
 */
export function revealSteps(text: string, maxMs = 2000, stepMs = 40): string[] {
  if (!text) return [""];
  // Границы слов: позиции сразу после каждого непробельного куска.
  const ends: number[] = [];
  const re = /\S+/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) ends.push(match.index + match[0].length);
  if (ends.length === 0) return [text];

  const maxSteps = Math.max(1, Math.floor(maxMs / stepMs));
  const wordsPerStep = Math.max(1, Math.ceil(ends.length / maxSteps));
  const steps: string[] = [];
  for (let i = wordsPerStep - 1; i < ends.length; i += wordsPerStep) steps.push(text.slice(0, ends[i]));
  if (steps.at(-1) !== text) steps.push(text);
  return steps;
}
