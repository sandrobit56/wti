"use client";
/**
 * File:        components/TablePanel.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-15
 * Version:     v1.3 — v12: "table9p--solo" while only you sit at the table (phones show one add line); hint
 *              shortened to Figma's "მარტო ჭამ? დაამატე ხალხი". v1.2 — denser: "თავიდან" in the header, one action row (სად შეჭამთ? + ვინ იხდის?),
 *              so 5 people fit beside the wheel without reaching the filter chips. v1.1 — two modes for 2+ people: "სათითაოდ" (each person spins in turn, the row
 *              shows their dish, ↻ re-spins one person) and "ერთად" (one shared dish). v1.0 base.
 * Description: "სუფრა" — the group panel left of the wheel. Add people with "+" (სტუმარი 2…5),
 *              rename each one inline, remove with "×". "ვინ იხდის?" runs a short roulette over
 *              the names that lands on the payer. Names live in this browser only.
 */
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { TABLE_MAX, addGuest, payerSteps, removeGuest, renameGuest, type TableMode } from "@/lib/table.ts";

type Props = {
  names: string[];
  onChange: (names: string[], removed?: number) => void;
  disabled: boolean;
  mode: TableMode;
  onMode: (m: TableMode) => void;
  picks: (string | null)[];          // dish NAME per person ("each" mode), aligned with names
  turn: number;                      // whose spin is next, -1 = everyone has a dish
  onRepick: (i: number) => void;     // clear one person's dish so they spin again
  onReset: () => void;
  onDone: () => void;                // go to "სად შეჭამ?"
};

export function TablePanel({ names, onChange, disabled, mode, onMode, picks, turn, onRepick, onReset, onDone }: Props) {
  const [lit, setLit] = useState<number | null>(null);   // the row the roulette is on
  const [payer, setPayer] = useState<number | null>(null);
  const timers = useRef<number[]>([]);
  const rolling = lit !== null && payer === null;

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  // a different table means a different bill
  function change(next: string[], removed?: number) { setPayer(null); setLit(null); onChange(next, removed); }

  function whoPays() {
    timers.current.forEach((t) => window.clearTimeout(t));
    setPayer(null);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const steps = payerSteps(names.length, Math.random);
    if (reduce) { const last = steps.at(-1)!.index; setLit(last); setPayer(last); return; }
    let at = 0;
    steps.forEach((s, k) => {
      at += s.delay;
      timers.current.push(window.setTimeout(() => {
        setLit(s.index);
        if (k === steps.length - 1) setPayer(s.index);
      }, at));
    });
  }

  const each = names.length > 1 && mode === "each";
  return (
    <aside className={names.length > 1 ? "table9p" : "table9p table9p--solo"} aria-label="სუფრა">   {/* --solo: on phones only the add line shows (Figma 358:860) */}
      <header className="table9p__head">
        <b>სუფრა</b>
        <span>
          {each && picks.some(Boolean) && <button type="button" className="table9p__reset" onClick={onReset} disabled={disabled}>თავიდან</button>}
          {names.length}/{TABLE_MAX}
        </span>
      </header>
      {names.length > 1 && (
        <div className="table9p__mode" role="radiogroup" aria-label="როგორ ვირჩევთ">
          <button role="radio" aria-checked={mode === "each"} className={mode === "each" ? "on" : ""} onClick={() => onMode("each")} disabled={disabled}>სათითაოდ</button>
          <button role="radio" aria-checked={mode === "shared"} className={mode === "shared" ? "on" : ""} onClick={() => onMode("shared")} disabled={disabled}>ერთად</button>
        </div>
      )}
      <ul className="table9p__list">
        {names.map((n, i) => (
          <li key={i} className={`table9p__row${lit === i ? " is-lit" : ""}${payer === i ? " is-payer" : ""}${each && turn === i ? " is-turn" : ""}`}>
            <Image className="table9p__ava" src={`/illustrations/people/diner-${i + 1}.webp`} alt="" width={64} height={64} />
            <input className="table9p__name" value={n} maxLength={20} aria-label={`სახელი ${i + 1}`} disabled={disabled}
              onChange={(e) => change(names.map((x, k) => (k === i ? e.target.value : x)))}
              onBlur={(e) => change(renameGuest(names, i, e.target.value))} />
            {each && (picks[i]
              ? <button type="button" className="table9p__dish" onClick={() => onRepick(i)} disabled={disabled} title="ხელახლა დაუტრიალე">{picks[i]} ↻</button>
              : <span className="table9p__dish table9p__dish--wait">{turn === i ? "ახლა მისი ჯერია" : "ელოდება"}</span>)}
            {payer === i && <span className="table9p__pays" role="status">იხდის!</span>}
            {i > 0 && payer !== i && (
              <button type="button" className="table9p__x" onClick={() => change(removeGuest(names, i), i)} disabled={disabled || rolling} aria-label={`მოაშორე ${n}`}>×</button>
            )}
          </li>
        ))}
      </ul>
      {names.length < TABLE_MAX && (
        <button type="button" className="table9p__add" onClick={() => change(addGuest(names))} disabled={disabled || rolling}>+ დაამატე სტუმარი</button>
      )}
      {names.length > 1 ? (
        <>
          {!each && <p className="table9p__hint">ბორბალი ერთ კერძს შეარჩევს მთელი სუფრისთვის.</p>}   {/* "each": the highlighted row already says whose turn it is */}
          <div className="table9p__actions">
            {each && turn === -1 && <button type="button" className="table9p__go" onClick={onDone}>სად შეჭამთ?</button>}
            <button type="button" className="table9p__pay" onClick={whoPays} disabled={rolling}>{payer === null ? "ვინ იხდის?" : "კიდევ"}</button>
          </div>
        </>
      ) : (
        <p className="table9p__hint">მარტო ჭამ? დაამატე ხალხი</p>
      )}
    </aside>
  );
}
