import { Marked, type Token } from "marked";

const SAFE_SCHEMES = new Set(["https", "http", "mailto", "tel"]);

/** Ссылка без опасной схемы: https/http/mailto/tel, относительный путь или якорь. */
export function isSafeHref(href: string): boolean {
  // Браузеры игнорируют пробелы и управляющие символы в схеме ("java\nscript:") — убираем их до проверки.
  const compact = href.replace(/[\s\u0000-\u001f]/g, "");
  const scheme = compact.match(/^([a-z][a-z0-9+.-]*):/i)?.[1];
  return scheme === undefined || SAFE_SCHEMES.has(scheme.toLowerCase());
}

/** Все адреса ссылок и картинок в Markdown. */
export function markdownHrefs(markdown: string): string[] {
  const hrefs: string[] = [];
  const parser = new Marked();
  parser.walkTokens(parser.lexer(markdown), (token: Token) => {
    if ((token.type === "link" || token.type === "image") && typeof token.href === "string") hrefs.push(token.href);
  });
  return hrefs;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** «[n]» → ссылка на источник n внизу статьи (только если такой источник есть). */
function linkSourceRefs(html: string, sourceCount: number): string {
  if (sourceCount <= 0) return html;
  return html.replace(/\[(\d{1,2})\]/g, (match, n: string) => {
    const index = Number(n);
    return index >= 1 && index <= sourceCount ? `<a href="#source-${index}" class="source-ref">[${index}]</a>` : match;
  });
}

/**
 * Markdown → HTML для статей: сырой HTML отбрасывается, опасные адреса ссылок и картинок
 * заменяются на "#", ссылки [n] в тексте (не в коде) ведут к источникам. Это защита при показе,
 * даже если статья попала в репозиторий без тестов.
 */
export function renderSafeMarkdown(markdown: string, sourceCount = 0): string {
  const parser = new Marked({
    renderer: {
      html: () => "",
      text(token) {
        // Вложенные токены (пункт списка, жирный) обрабатываются своими text-токенами —
        // ссылки создаём только в листовом тексте, иначе [n] обернулась бы дважды и попала в <code>.
        if ("tokens" in token && token.tokens) return this.parser.parseInline(token.tokens);
        return linkSourceRefs(escapeHtml(token.text), sourceCount);
      },
    },
    walkTokens(token: Token) {
      if ((token.type === "link" || token.type === "image") && !isSafeHref(token.href)) token.href = "#";
    },
  });
  return parser.parse(markdown, { async: false });
}
