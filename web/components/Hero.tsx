import { BookOpenCheck, Languages, ShieldCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";

const FACTS = [
  { key: "languages", Icon: Languages },
  { key: "topics", Icon: BookOpenCheck },
  { key: "sources", Icon: ShieldCheck },
] as const;

/** Первый экран: заголовок, подзаголовок и три факта о продукте. */
export async function Hero() {
  const t = await getTranslations("hero");
  return (
    <section className="flex flex-col justify-center py-2 lg:py-6">
      <h1 className="text-[32px] font-bold leading-tight tracking-tight text-ink lg:text-[48px]">{t("title")}</h1>
      <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted lg:text-xl">{t("subtitle")}</p>
      <ul className="mt-6 flex flex-wrap gap-2.5">
        {FACTS.map(({ key, Icon }) => (
          <li
            key={key}
            className="inline-flex items-center gap-2 rounded-full border border-tint-strong bg-white/80 px-3.5 py-1.5 text-[0.85rem] font-medium text-brand"
          >
            <Icon size={16} aria-hidden />
            {t(`facts.${key}`)}
          </li>
        ))}
      </ul>
    </section>
  );
}
