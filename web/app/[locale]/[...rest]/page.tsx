import { notFound } from "next/navigation";

// Любой неизвестный путь внутри языка (/ru/что-угодно) — локализованная страница 404.
export default function CatchAll() {
  notFound();
}
