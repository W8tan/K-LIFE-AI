import { parseAnswerBlocks } from "@/lib/chat/format";

/** Текст ответа модели: абзацы и списки. Выводится как текст — HTML из ответа не исполняется. */
export function AnswerBody({ text }: { text: string }) {
  return (
    <div className="space-y-2.5 leading-relaxed">
      {parseAnswerBlocks(text).map((block, i) => {
        if (block.kind === "p") return <p key={i}>{block.text}</p>;
        const List = block.kind === "ul" ? "ul" : "ol";
        return (
          <List key={i} className={`space-y-1 pl-5 ${block.kind === "ul" ? "list-disc" : "list-decimal"} marker:text-brand`}>
            {block.items.map((item, j) => (
              <li key={j}>{item}</li>
            ))}
          </List>
        );
      })}
    </div>
  );
}
