"use client";
/**
 * File:        components/SituationChips.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-13
 * Version:     v1.0
 * Description: The row of situation chips above the filter tokens ("ნაბახუსევი", "პაემანი" …).
 *   One tap sets several filters at once; the lit chip is derived from the current filters
 *   (lib/situations.activeSituation), so it can never disagree with what the wheel uses.
 */
import { SITUATIONS, type SituationId } from "@/lib/situations.ts";

type Props = { active: SituationId | null; onPick: (id: SituationId) => void; disabled?: boolean };

export function SituationChips({ active, onPick, disabled }: Props) {
  return (
    <div className="sit11" role="group" aria-label="სიტუაცია">
      <span className="sit11__label">დღეს:</span>
      {SITUATIONS.map((s) => (
        <button key={s.id} type="button" className={active === s.id ? "sit11__chip on" : "sit11__chip"}
          aria-pressed={active === s.id} disabled={disabled} onClick={() => onPick(s.id)}>
          {s.label}
        </button>
      ))}
    </div>
  );
}
