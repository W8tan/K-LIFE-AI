"use client";

import { useState, type ReactNode } from "react";
import { STICKY_BELOW_HEADER } from "@/lib/app/layout";

type Segment = { id: string; label: string; content: ReactNode };

/** Переключатель внутри раздела («Вакансии / Справочник», «Чат / Фото / Голос»). */
export function Segmented({ segments, initial }: { segments: Segment[]; initial?: string }) {
  const [active, setActive] = useState(initial ?? segments[0]?.id);
  return (
    <div>
      <div role="tablist" className={`sticky ${STICKY_BELOW_HEADER} z-[5] flex gap-1 bg-page/95 px-3 py-2 backdrop-blur`}>
        {segments.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={s.id === active}
            onClick={() => setActive(s.id)}
            className={`flex-1 rounded-xl px-2 py-2 text-[0.85rem] font-bold transition ${
              s.id === active ? "bg-brand text-white shadow-sm" : "bg-white text-muted ring-1 ring-line"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
      {segments.map((s) => (
        <div key={s.id} role="tabpanel" hidden={s.id !== active} className="px-3 pb-6 pt-1">
          {s.content}
        </div>
      ))}
    </div>
  );
}
