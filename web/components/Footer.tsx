import { getTranslations } from "next-intl/server";

export async function Footer() {
  const t = await getTranslations("footer");
  return (
    <footer className="mt-12 border-t border-line bg-white/60">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-1 px-4 py-5 text-[0.8rem] text-subtle sm:flex-row sm:justify-between">
        <span>{t("disclaimer")}</span>
        <span>{t("poweredBy")}</span>
      </div>
    </footer>
  );
}
