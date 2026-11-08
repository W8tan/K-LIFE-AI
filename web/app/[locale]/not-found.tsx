import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <section className="py-12 text-center">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <p className="mt-2 text-black/70 dark:text-white/70">{t("text")}</p>
      <Link href="/" className="mt-6 inline-block rounded-xl bg-teal-700 px-4 py-2 text-white hover:bg-teal-800">
        {t("back")}
      </Link>
    </section>
  );
}
