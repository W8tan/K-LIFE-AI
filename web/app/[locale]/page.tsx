import { redirect } from "next/navigation";
import { aiRedirectTarget } from "@/lib/app/tabs";

/** Старая главная: /ru и /ru?q=… → раздел AI (с тем же вопросом). */
export default async function HomeRedirect({ params, searchParams }: PageProps<"/[locale]">) {
  const { locale } = await params;
  const q = (await searchParams).q;
  redirect(aiRedirectTarget(locale, Array.isArray(q) ? q[0] : q));
}
