import {
  Armchair,
  Bike,
  BookOpen,
  Briefcase,
  Building2,
  ChefHat,
  Coffee,
  Factory,
  Fan,
  Home,
  Languages,
  Map,
  Monitor,
  Package,
  Shirt,
  Store,
  type LucideIcon,
} from "lucide-react";
import type { Listing } from "@/lib/listings/types";

const COLORS: Record<Listing["kind"], { from: string; to: string; fg: string }> = {
  job: { from: "#DBEAFE", to: "#EFF6FF", fg: "#1D4ED8" },
  rent: { from: "#FEF3C7", to: "#FFFBEB", fg: "#B45309" },
  used: { from: "#FCE7F3", to: "#FDF2F8", fg: "#BE185D" },
};

/** Иконка-иллюстрация по ключевому слову в id примера (вместо фото). */
const ICONS: [RegExp, LucideIcon][] = [
  [/cafe/, Coffee],
  [/warehouse/, Package],
  [/tutor|textbook/, BookOpen],
  [/factory/, Factory],
  [/translator/, Languages],
  [/restaurant/, ChefHat],
  [/convenience/, Store],
  [/guide/, Map],
  [/officetel|villa/, Building2],
  [/bicycle/, Bike],
  [/jacket|hanger/, Shirt],
  [/monitor/, Monitor],
  [/heater|purifier/, Fan],
  [/desk|mattress/, Armchair],
];

export function ListingArt({ listing, className = "" }: { listing: Listing; className?: string }) {
  const c = COLORS[listing.kind];
  if (listing.photo) {
    // Фото своего объявления — data URL из браузера.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={listing.photo} alt="" className={`object-cover ${className}`} />;
  }
  const Icon = ICONS.find(([re]) => re.test(listing.id))?.[1] ?? (listing.kind === "job" ? Briefcase : listing.kind === "rent" ? Home : Package);
  return (
    <div className={`flex items-center justify-center ${className}`} style={{ background: `linear-gradient(135deg, ${c.from}, ${c.to})`, color: c.fg }} aria-hidden>
      <Icon size={28} strokeWidth={1.8} />
    </div>
  );
}
