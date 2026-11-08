import { Briefcase, Clock, HeartPulse, House, IdCard, Landmark, Scale, Siren, type LucideIcon } from "lucide-react";
import type { TopicSlug } from "./topics";

/** Иконка каждой темы справочника (спецификация полировки, раздел 2). */
export const TOPIC_ICONS: Record<TopicSlug, LucideIcon> = {
  "part-time-work": Clock,
  "labor-rights": Scale,
  "job-search": Briefcase,
  "alien-registration": IdCard,
  "housing-rent": House,
  "bank-and-phone": Landmark,
  "health-insurance": HeartPulse,
  "emergency-help": Siren,
};
