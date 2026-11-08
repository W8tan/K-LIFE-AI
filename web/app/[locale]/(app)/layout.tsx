import { getTranslations, setRequestLocale } from "next-intl/server";
import { BottomBar } from "@/components/app/BottomBar";
import { PhoneFrame } from "@/components/app/PhoneFrame";

/** Каркас приложения: «телефон» на ноутбуке, экран раздела и нижняя панель. */
export default async function AppLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale); // иначе next-intl читает заголовки и страницы становятся динамическими
  const t = await getTranslations();
  return (
    <PhoneFrame title={t("app.title")} subtitle={t("hero.subtitle")} tryOnPhone={t("shell.tryOnPhone")} disclaimer={t("footer.disclaimer")}>
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      <BottomBar />
    </PhoneFrame>
  );
}
