import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Link } from "@/i18n/navigation";

export async function Header() {
  const t = await getTranslations("app");
  return (
    <header className="border-b border-line bg-white/70 backdrop-blur">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5 text-xl font-bold text-ink">
          <Image src="/logo.png" alt="" width={36} height={36} priority />
          {t("title")}
        </Link>
        <LanguageSwitcher />
      </div>
    </header>
  );
}
