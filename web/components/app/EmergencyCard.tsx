import { ChevronRight, Flame, Headset, Siren } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

const NUMBERS = [
  { tel: "112", key: "police", Icon: Siren },
  { tel: "119", key: "fire", Icon: Flame },
  { tel: "1345", key: "help", Icon: Headset },
] as const;

/** Экстренные номера — звонок одним нажатием; подробности в статье emergency-help. */
export async function EmergencyCard() {
  const t = await getTranslations("emergency");
  return (
    <section className="rounded-2xl border border-red-200 bg-red-50 p-3.5">
      <h2 className="font-bold text-red-900">{t("title")}</h2>
      <div className="mt-2.5 grid grid-cols-3 gap-2">
        {NUMBERS.map(({ tel, key, Icon }) => (
          <a
            key={tel}
            href={`tel:${tel}`}
            className="flex flex-col items-center gap-1 rounded-xl bg-white py-2.5 text-red-700 shadow-sm ring-1 ring-red-100 active:scale-95"
          >
            <Icon size={20} aria-hidden />
            <span className="text-lg font-extrabold leading-none">{tel}</span>
            <span className="text-center text-[0.68rem] font-medium leading-tight text-red-900">{t(key)}</span>
          </a>
        ))}
      </div>
      <Link href="/topics/emergency-help" className="mt-2.5 flex items-center justify-between text-[0.8rem] font-medium text-red-800">
        {t("more")}
        <ChevronRight size={16} aria-hidden />
      </Link>
    </section>
  );
}
