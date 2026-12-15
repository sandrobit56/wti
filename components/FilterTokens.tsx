/**
 * File:        components/FilterTokens.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-15
 * Version:     v2.2 — head in Mtavruli like Figma. v2.1 — v12 (Figma 349:2396): a "ფილტრი" head (icon + title, opens the sheet, shows +N extra
 *              filters) over a tinted box of four rows — icon first, then the label; taste and diet get
 *              their own icons (public/icons/taste|diet.svg). v2.0 — Sandro's frame 277:2: a column of compact pills beside the wheel. City + a
 *              round filters button on the first row; an active filter turns blush and gets its own
 *              × that clears just that filter. Icons are Figma's (public/icons/location|money|cancel).
 *              v1.0 — the filters as a row of stickers under the wheel.
 * Description: Shows the current filter choices. Tapping a pill opens the full FilterPanel in the
 *   shared Sheet; tapping a pill's × clears that one filter in place (no sheet).
 */
"use client";

import Image from "next/image";
import type { Diet, Filters, Taste } from "@/lib/spin.ts";

const TASTE_LABEL: Record<Taste, string> = { spicy: "ცხარე", light: "მსუბუქი", healthy: "ჯანსაღი", georgian: "ქართული", sweet: "ტკბილი", fast: "სწრაფი" };
const DIET_LABEL: Record<Diet, string> = { vegetarian: "ვეგეტარიანული", vegan: "ვეგანური" };

type Props = { filters: Filters; place: string | null; radius: number; onOpen: () => void; onChange: (f: Filters) => void };

/** "ცხარე" or "ცხარე +1" — first choice plus how many more. */
function summary<T extends string>(ids: T[], labels: Record<T, string>, empty: string): [string, boolean] {
  if (!ids.length) return [empty, false];
  return [`${labels[ids[0]]}${ids.length > 1 ? ` +${ids.length - 1}` : ""}`, true];
}

type Token = { key: string; label: string; on: boolean; icon?: string; clear?: Partial<Filters>; wide?: boolean };

export function FilterTokens({ filters: f, place, radius, onOpen, onChange }: Props) {
  const more = f.cuisines.length + f.categories.length + f.meals.length;
  const [taste, tasteOn] = summary(f.tastes, TASTE_LABEL, "გემო");
  const [diet, dietOn] = summary(f.diet, DIET_LABEL, "დიეტა");
  const rest: Token[] = [
    { key: "price", label: f.priceMax === 3 ? "ბიუჯეტი" : `≤${f.priceMax === 1 ? 15 : 35} ₾`, on: f.priceMax < 3, icon: "money", clear: { priceMax: 3 } },
    { key: "taste", label: taste, on: tasteOn, icon: "taste", clear: { tastes: [] } },
    { key: "diet", label: diet, on: dietOn, icon: "diet", clear: { diet: [] }, wide: true },
  ];

  const pill = (t: Token) => (
    <span key={t.key} className={t.on ? "tok9 on" : "tok9"}>
      <button type="button" className="tok9__main" onClick={onOpen}>
        {t.icon && <Image src={`/icons/${t.icon}.svg`} alt="" width={24} height={24} />}
        <span>{t.label}</span>
      </button>
      {t.on && t.clear && (
        <button type="button" className="tok9__x" onClick={() => onChange({ ...f, ...t.clear })} aria-label={`მოხსენი: ${t.label}`}>
          {/* Figma uses two sizes of the same × — the larger one on the last pill */}
          <Image src={t.wide ? "/icons/cancel-lg.svg" : "/icons/cancel.svg"} alt="" width={20} height={t.wide ? 16 : 20} />
        </button>
      )}
    </span>
  );

  return (
    <div className="tokens tokens9" role="group" aria-label="ფილტრები">
      <button type="button" className="filter12__head" onClick={onOpen} aria-label={`ყველა ფილტრი${more ? `, ${more} არჩეული` : ""}`}>
        <Image src="/icons/filters.svg" alt="" width={24} height={24} />
        <span>ᲤᲘᲚᲢᲠᲘ</span>   {/* Figma 349:2399: Mtavruli; the button's aria-label carries the readable word */}
        {more ? <b>+{more}</b> : null}
      </button>
      <div className="filter12__box">
        <div className="tokens9__row">
          <span className={place ? "tok9 on" : "tok9"}>
            <button type="button" className="tok9__main" onClick={onOpen}>
              <Image src="/icons/location.svg" alt="" width={24} height={24} />
              <span>{place ? `${place} · ${radius} კმ` : "თბილისი"}</span>
            </button>
          </span>
        </div>
        {rest.map(pill)}
      </div>
    </div>
  );
}
