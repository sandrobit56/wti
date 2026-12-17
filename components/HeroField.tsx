"use client";
/**
 * File:        components/HeroField.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-16
 * Version:     0.2 — richer stage: rays from the plate, a coral word ring round it, floating depth
 *              layers, a spark burst on landing, Hermes in the clouds (all from our v12 vocabulary).
 *              v0.1 — lab prototype (replaces the wheel only after Sandro approves it)
 * Description: Hero concept "სუფრის ველი". Every dish sticker floats around an empty plate.
 *              The filters ARE the interaction: each chip pulls the dishes that fit towards the
 *              plate and pushes the rest away, so "how many are left" is something you see, not
 *              a number you read. "მოიტანე" stirs the ones left and one lands on the plate.
 *              Matching and picking use the same lib/spin.ts rules as the wheel (one logic).
 */
import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { DISHES } from "@/lib/catalog.ts";
import { stickerSrc } from "@/lib/stickers.ts";
import { DEFAULT_FILTERS, NO_PREFS, isAllowed, spin, SpinError, type Filters, type Mood, type SpinContext, type Taste, type Diet } from "@/lib/spin.ts";
import { SITUATIONS, applySituation, type SituationId } from "@/lib/situations.ts";

type Chip =
  | { kind: "situation"; id: SituationId; label: string }
  | { kind: "taste"; id: Taste; label: string }
  | { kind: "diet"; id: Diet; label: string };

const CHIPS: Chip[] = [
  ...SITUATIONS.map((s) => ({ kind: "situation" as const, id: s.id, label: s.label })),
  { kind: "taste", id: "spicy", label: "ცხარე" },
  { kind: "taste", id: "georgian", label: "ქართული" },
  { kind: "taste", id: "sweet", label: "ტკბილი" },
  { kind: "diet", id: "vegetarian", label: "ვეგეტარიანული" },
];

/** Fixed places on an ellipse around the plate (golden angle), so the field never reshuffles on its own. */
const SPOTS = DISHES.map((d, i) => {
  const a = i * 2.39996;
  const r = 0.46 + 0.54 * Math.sqrt((i + 0.5) / DISHES.length);
  return { slug: d.slug, name: d.name, x: Math.cos(a) * r, y: Math.sin(a) * r, depth: 0.4 + ((i * 37) % 10) / 16, tilt: ((i * 53) % 30) - 15 };
});

type Phase = { kind: "idle" } | { kind: "stirring"; slug: string } | { kind: "landed"; slug: string; name: string };

export function HeroField() {
  const [situation, setSituation] = useState<SituationId | null>(null);
  const [tastes, setTastes] = useState<Taste[]>([]);
  const [diet, setDiet] = useState<Diet[]>([]);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const stage = useRef<HTMLDivElement>(null);

  const ctx = useMemo<SpinContext>(() => {
    const base: { filters: Filters; mood: Mood | null } = situation
      ? applySituation(SITUATIONS.find((s) => s.id === situation)!)
      : { filters: DEFAULT_FILTERS, mood: null };
    const filters: Filters = { ...base.filters, tastes: [...new Set([...base.filters.tastes, ...tastes])], diet };
    return { filters, now: new Date(), excluded: [], random: false, available: null, prefs: NO_PREFS, mood: base.mood, history: [] };
  }, [situation, tastes, diet]);

  const fits = useMemo(() => new Set(DISHES.filter((d) => isAllowed(d, ctx)).map((d) => d.slug)), [ctx]);
  const tooFew = fits.size < 3;

  const pressed = (c: Chip) =>
    c.kind === "situation" ? situation === c.id : c.kind === "taste" ? tastes.includes(c.id) : diet.includes(c.id);

  function toggle(c: Chip) {
    setPhase({ kind: "idle" });
    if (c.kind === "situation") setSituation((s) => (s === c.id ? null : c.id));
    else if (c.kind === "taste") setTastes((t) => (t.includes(c.id) ? t.filter((x) => x !== c.id) : [...t, c.id]));
    else setDiet((t) => (t.includes(c.id) ? t.filter((x) => x !== c.id) : [...t, c.id]));
  }

  function bring() {
    let r;
    try { r = spin(DISHES, ctx, Math.random); }
    catch (e) { if (e instanceof SpinError) return; throw e; }   // the button is disabled below 3; anything else is a bug
    const d = r.wheel[r.winnerIndex];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPhase({ kind: "stirring", slug: d.slug });
    window.setTimeout(() => setPhase({ kind: "landed", slug: d.slug, name: d.name }), calm ? 0 : 1500);
  }

  // pointer parallax: one CSS variable pair on the stage, each sticker moves by its own depth
  function onMove(e: React.PointerEvent) {
    const el = stage.current;
    if (!el || e.pointerType !== "mouse") return;
    const b = el.getBoundingClientRect();
    el.style.setProperty("--mx", String((e.clientX - b.left) / b.width - 0.5));
    el.style.setProperty("--my", String((e.clientY - b.top) / b.height - 0.5));
  }

  const winner = phase.kind === "idle" ? null : phase.slug;

  return (
    <section className="hf12" aria-labelledby="hf12-title">
      <div ref={stage} className={`hf12__stage hf12--${phase.kind}`} onPointerMove={onMove}>
        {/* backdrop: slow rays from the plate, clouds along the bottom, Hermes (he "brings" the dish) */}
        <div className="hf12__rays" aria-hidden="true" />
        <Image className="hf12__clouds" src="/collage/clouds-soft.webp" alt="" aria-hidden="true" width={1600} height={406} sizes="100vw" />
        <Image className="hf12__hermes" src="/collage/hermes.webp" alt="" aria-hidden="true" width={888} height={1519} sizes="300px" />

        <div className="hf12__field" aria-hidden="true">
          {SPOTS.map((s) => {
            const fit = fits.has(s.slug);
            const on = winner === s.slug;
            return (
              <span key={s.slug}
                className={`hf12__dish${fit ? " is-fit" : ""}${on ? " is-winner" : ""}${s.depth < 0.7 ? " is-back" : ""}`}
                style={{ ["--x" as string]: s.x, ["--y" as string]: s.y, ["--z" as string]: s.depth, ["--t" as string]: `${s.tilt}deg` }}>
                <span className="hf12__bob" style={{ ["--d" as string]: `${-(s.depth * 9).toFixed(2)}s` }}>
                  <Image src={stickerSrc(s.slug)} alt="" width={256} height={256} sizes="(max-width: 760px) 56px, 88px" />
                </span>
              </span>
            );
          })}
        </div>

        {/* the empty plate asks the question; once a dish lands on it, the dish's name answers below */}
        <div className="hf12__plate">
          <svg className="hf12__ring" viewBox="0 0 200 200" aria-hidden="true">
            <defs><path id="hf12-ring" d="M100 100 m-88 0 a88 88 0 1 1 176 0 a88 88 0 1 1 -176 0" /></defs>
            <text><textPath href="#hf12-ring" textLength={545} lengthAdjust="spacing">აირჩიე · მოგიტანთ · შეჭამე · აირჩიე · მოგიტანთ · შეჭამე ·</textPath></text>
          </svg>
          <h1 id="hf12-title" className="hf12__title">რა ვჭამოთ?</h1>
          {phase.kind === "landed" && (
            <span className="hf12__sparks" key={phase.slug} aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ ["--a" as string]: `${i * 36 + 8}deg` }} />)}
            </span>
          )}
        </div>
        <p className="hf12__name" aria-live="polite" key={phase.kind === "landed" ? phase.slug : "none"}>{phase.kind === "landed" ? phase.name : ""}</p>

        <div className="hf12__controls">
          <div className="hf12__chips" role="group" aria-label="რის ხასიათზე ხარ">
            {CHIPS.map((c) => (
              <button key={`${c.kind}-${c.id}`} type="button" className="hf12__chip" aria-pressed={pressed(c)} onClick={() => toggle(c)}>{c.label}</button>
            ))}
          </div>
          <p className="hf12__count" aria-live="polite">
            {tooFew ? "ცოტა კერძი დარჩა — მოხსენი ერთი ფილტრი" : `${fits.size} კერძი ერგება`}
          </p>
          <button type="button" className="hf12__go" onClick={bring}
            disabled={tooFew || phase.kind === "stirring"}>
            {phase.kind === "landed" ? "სხვა მომიტანე" : "მომიტანე"}
          </button>
        </div>
      </div>
    </section>
  );
}
