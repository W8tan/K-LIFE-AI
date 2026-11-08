/** Блок ответа модели для показа: абзац или список. HTML из ответа не выводится — только текст. */
export type AnswerBlock = { kind: "p"; text: string } | { kind: "ul" | "ol"; items: string[] };

const BULLET_RE = /^\s*[-*•]\s+(.*)$/;
const NUMBERED_RE = /^\s*\d+[.)]\s+(.*)$/;

function clean(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, "$1").trim();
}

/** Разбирает ответ: пустая строка — граница блока, строки "- " / "1. " — списки. */
export function parseAnswerBlocks(text: string): AnswerBlock[] {
  const blocks: AnswerBlock[] = [];
  let paragraph: string[] = [];

  const flushParagraph = () => {
    const joined = clean(paragraph.join(" "));
    if (joined) blocks.push({ kind: "p", text: joined });
    paragraph = [];
  };
  const pushItem = (kind: "ul" | "ol", item: string) => {
    const value = clean(item);
    if (!value) return;
    const last = blocks.at(-1);
    if (last && last.kind === kind && paragraph.length === 0) last.items.push(value);
    else blocks.push({ kind, items: [value] });
  };

  let previousBlank = true;
  for (const line of text.split("\n")) {
    const bullet = line.match(BULLET_RE);
    const numbered = line.match(NUMBERED_RE);
    if (!line.trim()) {
      flushParagraph();
      previousBlank = true;
      continue;
    }
    if (bullet || numbered) {
      flushParagraph();
      const kind = bullet ? "ul" : "ol";
      // Пустая строка между пунктами одного вида не разрывает список.
      if (previousBlank && blocks.at(-1)?.kind !== kind) blocks.push({ kind, items: [] });
      pushItem(kind, (bullet ?? numbered)![1]);
    } else {
      paragraph.push(line.trim());
    }
    previousBlank = false;
  }
  flushParagraph();
  return blocks.filter((b) => b.kind === "p" || b.items.length > 0);
}
