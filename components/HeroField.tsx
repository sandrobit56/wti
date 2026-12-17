"use client";
/**
 * File:        components/HeroField.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-17
 * Version:     0.3 — filters in a panel on the right (max 4 active), real-food cut-outs,
 *              white porcelain plate, and the after-pick flow in the same panel:
 *              alone / with friends → names → one "არა" each → where → who pays.
 *              v0.2 — rays, word ring, depth float, sparks, Hermes. v0.1 — lab prototype.
 * Description: Hero concept "სუფრის ველი". Every dish floats around an empty plate; filters pull
 *              the dishes that fit towards it and push the rest away. "მომიტანე" stirs what is
 *              left and one dish lands on the plate. Matching, picking and "who pays" reuse
 *              lib/spin.ts and lib/table.ts, so the rules stay in one place.
 */
import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { DISHES, type Dish } from "@/lib/catalog.ts";
import { dishImage } from "@/lib/cutouts.ts";
import { DEFAULT_FILTERS, NO_PREFS, isAllowed, spin, SpinError, type Filters, type Mood, type SpinContext, type Taste, type Diet } from "@/lib/spin.ts";
import { SITUATIONS, applySituation, type SituationId } from "@/lib/situations.ts";
import { TABLE_MAX, addGuest, removeGuest, renameGuest, payerSteps } from "@/lib/table.ts";
import { NEIGHBORHOODS, mapsDirectionsUrl } from "@/lib/places.ts";
import { deliveryLinks } from "@/lib/integrations/delivery.ts";
import { km, useNearbyVenues } from "./Paths";
import type { Place } from "./FilterPanel";

/** More than four filters empties the field too often and stops feeling like a choice. */
export const MAX_ACTIVE = 4;

type Chip =
  | { kind: "situation"; id: SituationId; label: string }
  | { kind: "taste"; id: Taste; label: string }
  | { kind: "diet"; id: Diet; label: string };

const GROUPS: { title: string; chips: Chip[] }[] = [
  { title: "როგორ ხარ", chips: SITUATIONS.map((s) => ({ kind: "situation" as const, id: s.id, label: s.label })) },
  { title: "გემო", chips: [
    { kind: "taste", id: "spicy", label: "ცხარე" },
    { kind: "taste", id: "georgian", label: "ქართული" },
    { kind: "taste", id: "light", label: "მსუბუქი" },
    { kind: "taste", id: "sweet", label: "ტკბილი" },
  ] },
  { title: "კვება", chips: [{ kind: "diet", id: "vegetarian", label: "ვეგეტარიანული" }] },
];

/** Fixed places on an ellipse around the plate (golden angle), so the field never reshuffles on its own. */
const SPOTS = DISHES.map((d, i) => {
  const a = i * 2.39996;
  const r = 0.6 + 0.4 * Math.sqrt((i + 0.5) / DISHES.length);
  return { slug: d.slug, x: Math.cos(a) * r, y: Math.sin(a) * r, depth: 0.4 + ((i * 37) % 10) / 16, tilt: ((i * 53) % 24) - 12 };
});

type Phase = { kind: "idle" } | { kind: "stirring"; dish: Dish } | { kind: "landed"; dish: Dish };
type Step = "who" | "friends" | "veto" | "where" | "pay";
type Payer = { lit: number; done: boolean } | null;

export function HeroField() {
  const [situation, setSituation] = useState<SituationId | null>(null);
  const [tastes, setTastes] = useState<Taste[]>([]);
  const [diet, setDiet] = useState<Diet[]>([]);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [step, setStep] = useState<Step>("who");
  const [names, setNames] = useState<string[]>(["შენ", "სტუმარი 2"]);
  const [vetoed, setVetoed] = useState<number[]>([]);      // seats that already said "არა"
  const [excluded, setExcluded] = useState<string[]>([]);  // dishes the table turned down
  const [hood, setHood] = useState(0);
  const [payer, setPayer] = useState<Payer>(null);
  const [withFriends, setWithFriends] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  const active = (situation ? 1 : 0) + tastes.length + diet.length;
  const full = active >= MAX_ACTIVE;

  const ctx = useMemo<SpinContext>(() => {
    const base: { filters: Filters; mood: Mood | null } = situation
      ? applySituation(SITUATIONS.find((s) => s.id === situation)!)
      : { filters: DEFAULT_FILTERS, mood: null };
    const filters: Filters = { ...base.filters, tastes: [...new Set([...base.filters.tastes, ...tastes])], diet };
    return { filters, now: new Date(), excluded, random: false, available: null, prefs: NO_PREFS, mood: base.mood, history: [] };
  }, [situation, tastes, diet, excluded]);

  const fits = useMemo(() => new Set(DISHES.filter((d) => isAllowed(d, ctx)).map((d) => d.slug)), [ctx]);
  const tooFew = fits.size < 3;

  const pressed = (c: Chip) =>
    c.kind === "situation" ? situation === c.id : c.kind === "taste" ? tastes.includes(c.id) : diet.includes(c.id);

  function toggle(c: Chip) {
    if (c.kind === "situation") setSituation((s) => (s === c.id ? null : c.id));
    else if (c.kind === "taste") setTastes((t) => (t.includes(c.id) ? t.filter((x) => x !== c.id) : [...t, c.id]));
    else setDiet((t) => (t.includes(c.id) ? t.filter((x) => x !== c.id) : [...t, c.id]));
  }

  /** Stir and land one dish. Returns false when too few dishes are left to make it a choice. */
  function bring(extraExcluded: string[] = []): boolean {
    let r;
    try { r = spin(DISHES, { ...ctx, excluded: [...ctx.excluded, ...extraExcluded] }, Math.random); }
    catch (e) { if (e instanceof SpinError) return false; throw e; }   // anything else is a bug: let it surface
    const dish = r.wheel[r.winnerIndex];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPhase({ kind: "stirring", dish });
    window.setTimeout(() => setPhase({ kind: "landed", dish }), calm ? 0 : 1500);
    return true;
  }

  function start() { setStep("who"); setWithFriends(false); setVetoed([]); setExcluded([]); setPayer(null); bring(); }
  function restart() { setPhase({ kind: "idle" }); setStep("who"); setVetoed([]); setExcluded([]); setPayer(null); }

  function veto(seat: number) {
    if (phase.kind !== "landed") return;
    if (!bring([phase.dish.slug])) return;            // nothing left to offer: keep the current dish
    setExcluded((x) => [...x, phase.dish.slug]);
    setVetoed((v) => [...v, seat]);
  }

  function whoPays() {
    const steps = payerSteps(names.length, Math.random);
    let t = 0;
    setPayer({ lit: steps[0].index, done: false });
    steps.forEach((s, k) => {
      t += s.delay;
      window.setTimeout(() => setPayer({ lit: s.index, done: k === steps.length - 1 }), t);
    });
  }

  function onMove(e: React.PointerEvent) {
    const el = stage.current;
    if (!el || e.pointerType !== "mouse") return;
    const b = el.getBoundingClientRect();
    el.style.setProperty("--mx", String((e.clientX - b.left) / b.width - 0.5));
    el.style.setProperty("--my", String((e.clientY - b.top) / b.height - 0.5));
  }

  const winner = phase.kind === "idle" ? null : phase.dish;

  return (
    <section id="wheel" className="hf12" aria-labelledby="hf12-title">
      <div ref={stage} className={`hf12__stage hf12--${phase.kind}${step === "pay" ? " hf12--pay" : ""}`} onPointerMove={onMove}>
        <div className="hf12__scene">
          <div className="hf12__rays" aria-hidden="true" />
          <Image className="hf12__clouds" src="/collage/clouds-soft.webp" alt="" aria-hidden="true" width={1600} height={406} sizes="100vw" />
          <Image className="hf12__hermes" src="/collage/hermes.webp" alt="" aria-hidden="true" width={888} height={1519} sizes="240px" />

          <div className="hf12__field" aria-hidden="true">
            {SPOTS.map((s) => (
              <span key={s.slug}
                className={`hf12__dish${fits.has(s.slug) ? " is-fit" : ""}${winner?.slug === s.slug ? " is-winner" : ""}${s.depth < 0.7 ? " is-back" : ""}`}
                style={{ ["--x" as string]: s.x, ["--y" as string]: s.y, ["--z" as string]: s.depth, ["--t" as string]: `${s.tilt}deg` }}>
                <span className="hf12__bob" style={{ ["--d" as string]: `${-(s.depth * 9).toFixed(2)}s` }}>
                  <Image src={dishImage(s.slug).src} alt="" width={384} height={384} sizes="(max-width: 760px) 60px, 96px" />
                </span>
              </span>
            ))}
          </div>

          {/* white porcelain: rim, well, one thin coral line; the word ring sits just outside it */}
          <div className="hf12__plate">
            <svg className="hf12__ring" viewBox="0 0 200 200" aria-hidden="true">
              <defs><path id="hf12-ring" d="M100 100 m-94 0 a94 94 0 1 1 188 0 a94 94 0 1 1 -188 0" /></defs>
              <text><textPath href="#hf12-ring" textLength={582} lengthAdjust="spacing">აირჩიე · მოგიტანთ · შეჭამე · აირჩიე · მოგიტანთ · შეჭამე ·</textPath></text>
            </svg>
            <h1 id="hf12-title" className="hf12__title">რა ვჭამოთ?</h1>
            {phase.kind === "landed" && step !== "pay" && (
              <span className="hf12__sparks" key={phase.dish.slug} aria-hidden="true">
                {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ ["--a" as string]: `${i * 36 + 8}deg` }} />)}
              </span>
            )}
            {step === "pay" && (
              <ol className="hf12__seats" aria-label="ვინ ზის სუფრასთან">
                {names.map((n, i) => (
                  <li key={i} style={{ ["--i" as string]: i, ["--n" as string]: names.length }}
                    className={payer?.lit === i ? (payer.done ? "is-payer" : "is-lit") : undefined}>{n}</li>
                ))}
              </ol>
            )}
          </div>
        </div>

        <aside className="hf12__panel" aria-label={phase.kind === "idle" ? "ფილტრები" : "შემდეგი ნაბიჯი"}>
          {phase.kind === "idle" ? (
            <>
              <div className="hf12__panel-head">
                <h2>ფილტრები</h2>
                <span className={full ? "hf12__quota is-full" : "hf12__quota"}>{active}/{MAX_ACTIVE}</span>
              </div>
              {GROUPS.map((g) => (
                <div key={g.title} className="hf12__group" role="group" aria-label={g.title}>
                  <h3>{g.title}</h3>
                  <div className="hf12__chips">
                    {g.chips.map((c) => {
                      const on = pressed(c);
                      // a situation chip swaps the current one, so it never adds to the count
                      const locked = full && !on && !(c.kind === "situation" && situation);
                      return (
                        <button key={`${c.kind}-${c.id}`} type="button" className="hf12__chip" aria-pressed={on} disabled={locked} onClick={() => toggle(c)}>{c.label}</button>
                      );
                    })}
                  </div>
                </div>
              ))}
              <p className="hf12__note" aria-live="polite">
                {full ? "მაქსიმუმ 4 ფილტრი. ახლის ასარჩევად ერთი მოხსენი." : tooFew ? "ცოტა კერძი დარჩა. მოხსენი ერთი ფილტრი." : `${fits.size} კერძი ერგება`}
              </p>
              <button type="button" className="hf12__go" onClick={start} disabled={tooFew}>მომიტანე</button>
            </>
          ) : phase.kind === "stirring" ? (
            <p className="hf12__wait" aria-live="polite">ვურევთ…</p>
          ) : (
            <Flow dish={phase.dish} step={step} setStep={setStep} names={names} setNames={setNames}
              vetoed={vetoed} onVeto={veto} hood={hood} setHood={setHood} friends={withFriends}
              choose={(f) => { setWithFriends(f); setStep(f ? "friends" : "where"); }}
              payer={payer} onPay={whoPays} onAgain={() => bring([phase.dish.slug])} onRestart={restart} />
          )}
        </aside>
      </div>
    </section>
  );
}

type FlowProps = {
  dish: Dish; step: Step; setStep: (s: Step) => void;
  names: string[]; setNames: (n: string[]) => void; vetoed: number[]; onVeto: (seat: number) => void;
  hood: number; setHood: (i: number) => void; friends: boolean; choose: (withFriends: boolean) => void;
  payer: Payer; onPay: () => void; onAgain: () => void; onRestart: () => void;
};

/** The dish name and the photo credit its licence requires; every step starts with it. */
function Picked({ dish }: { dish: Dish }) {
  const img = dishImage(dish.slug);
  return (
    <div className="hf12__picked">
      <p className="hf12__eyebrow">დღეს ჭამ</p>
      <h2 className="hf12__dishname">{dish.name}</h2>
      {img.real && <p className="hf12__credit">ფოტო: <a href={img.source} target="_blank" rel="noopener noreferrer">{img.author}</a>, {img.license}</p>}
    </div>
  );
}

/** The after-pick steps, one at a time in the right panel. */
function Flow(p: FlowProps) {
  if (p.step === "who") return (
    <>
      <Picked dish={p.dish} />
      <p className="hf12__ask">მარტო ჭამ თუ მეგობრებთან ერთად?</p>
      <div className="hf12__row">
        <button type="button" className="hf12__btn" onClick={() => p.choose(false)}>მარტო</button>
        <button type="button" className="hf12__btn" onClick={() => p.choose(true)}>მეგობრებთან</button>
      </div>
      <button type="button" className="hf12__link" onClick={p.onAgain}>სხვა კერძი მომიტანე</button>
    </>
  );

  if (p.step === "friends") return (
    <>
      <Picked dish={p.dish} />
      <p className="hf12__ask">ვინ ზის სუფრასთან?</p>
      <ul className="hf12__names">
        {p.names.map((n, i) => (
          <li key={`${i}-${n}`}>
            <input aria-label={`სტუმარი ${i + 1}`} defaultValue={n} maxLength={20}
              onBlur={(e) => p.setNames(renameGuest(p.names, i, e.currentTarget.value))} />
            {i > 0 && <button type="button" className="hf12__x" aria-label={`${n} წაშალე`} onClick={() => p.setNames(removeGuest(p.names, i))}>×</button>}
          </li>
        ))}
      </ul>
      {p.names.length < TABLE_MAX && <button type="button" className="hf12__link" onClick={() => p.setNames(addGuest(p.names))}>+ დაამატე მეგობარი</button>}
      <button type="button" className="hf12__go" onClick={() => p.setStep("veto")}>გაგრძელება</button>
    </>
  );

  if (p.step === "veto") return (
    <>
      <Picked dish={p.dish} />
      <p className="hf12__ask">ყველას შეუძლია ერთხელ თქვას „არა“. მაშინ ახალი კერძი მოვა.</p>
      <ul className="hf12__votes">
        {p.names.map((n, i) => (
          <li key={i}><span>{n}</span>
            <button type="button" className="hf12__no" disabled={p.vetoed.includes(i)} onClick={() => p.onVeto(i)}>
              {p.vetoed.includes(i) ? "უკვე თქვა" : "არა"}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="hf12__go" onClick={() => p.setStep("where")}>ყველა თანახმაა</button>
    </>
  );

  if (p.step === "where") return <Where {...p} />;

  return (
    <>
      <Picked dish={p.dish} />
      <p className="hf12__ask" aria-live="polite">
        {p.payer?.done ? `დღეს ${p.names[p.payer.lit]} იხდის` : p.payer ? "სახელები ტრიალებს…" : "თეფშის ირგვლივ სახელები დატრიალდება და ერთზე გაჩერდება."}
      </p>
      {(!p.payer || p.payer.done) && <button type="button" className="hf12__go" onClick={p.onPay}>{p.payer ? "კიდევ ერთხელ" : "დაატრიალე"}</button>}
      <button type="button" className="hf12__link" onClick={p.onRestart}>თავიდან დაწყება</button>
    </>
  );
}

function Where(p: FlowProps) {
  const n = NEIGHBORHOODS[p.hood];
  // must be the same object between renders: useNearbyVenues re-fetches when `place` changes
  const place = useMemo<Place>(() => ({ label: n.name, center: n.center, wolt: n.wolt }), [n]);
  const near = useNearbyVenues(p.dish, place, 2, 3);
  const links = deliveryLinks({ district: n.wolt, surface: "result" });
  return (
    <>
      <Picked dish={p.dish} />
      <p className="hf12__ask">სად ჭამთ?</p>
      <label className="hf12__select">
        <span>უბანი</span>
        <select value={p.hood} onChange={(e) => p.setHood(Number(e.currentTarget.value))}>
          {NEIGHBORHOODS.map((h, i) => <option key={h.name} value={i}>{h.name}</option>)}
        </select>
      </label>
      <ul className="hf12__venues" aria-live="polite">
        {near.kind === "loading" && <li className="hf12__muted">ვეძებთ ახლომახლო ადგილებს…</li>}
        {near.kind === "error" && <li className="hf12__muted">{near.message}</li>}
        {near.kind === "ready" && near.venues.length === 0 && <li className="hf12__muted">2 კმ-ში ვერ ვიპოვეთ. სცადე მიტანა.</li>}
        {near.kind === "ready" && near.venues.map((v) => (
          <li key={v.id}><a href={mapsDirectionsUrl(v)} target="_blank" rel="noopener noreferrer"><b>{v.name}</b><span>{km(v.distanceKm)}</span></a></li>
        ))}
      </ul>
      <p className="hf12__sub">ან შინ მოგიტანენ</p>
      <div className="hf12__row">
        {links.map((l) => <a key={l.id} className="hf12__btn" href={l.url} target="_blank" rel="noopener noreferrer">{l.name}</a>)}
      </div>
      {p.friends
        ? <button type="button" className="hf12__go" onClick={() => p.setStep("pay")}>ვინ გადაიხდის?</button>
        : <button type="button" className="hf12__link" onClick={p.onRestart}>თავიდან დაწყება</button>}
    </>
  );
}
