import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Определяет язык (Accept-Language → ru/ko/en, иначе en) и переводит "/" на "/{locale}".
export default createMiddleware(routing);

export const config = {
  // Всё, кроме API, служебных путей Next.js и файлов с расширением.
  matcher: "/((?!api|samples|_next|_vercel|.*\\..*).*)",
};
