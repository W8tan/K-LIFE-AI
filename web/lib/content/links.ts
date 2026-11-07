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

/**
 * Markdown → HTML для статей: сырой HTML отбрасывается, опасные адреса ссылок и картинок
 * заменяются на "#". Это защита при показе, даже если статья попала в репозиторий без тестов.
 */
const safeMarked = new Marked({
  renderer: {
    html: () => "",
  },
  walkTokens(token: Token) {
    if ((token.type === "link" || token.type === "image") && !isSafeHref(token.href)) token.href = "#";
  },
});

export function renderSafeMarkdown(markdown: string): string {
  return safeMarked.parse(markdown, { async: false });
}
