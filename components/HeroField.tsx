"use client";
/**
 * File:        components/HeroField.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-18
 * Version:     1.0 — the home hero. Plate and filter are one object: the filters sit right under the
 *              plate and what you pick is written round its rim (at most four = the filter limit).
 *              After a pick everything happens under the dish, centred: alone / with friends → one
 *              "არა" each → "სად შეჭამ?" hands the dish (and the table) to the next section.
 *              Livelier ground: Figma's blush gradient, the hero rays, both clouds drifting.
 *              v0.5 — Figma v12 pass. v0.4 — ring of 12, order pad. v0.3 — after-pick flow,
 *              real-food cut-outs. v0.1–0.2 — lab prototype.
 * Description: Hero "სუფრის ველი". Twelve dishes ring an empty porcelain plate; filters pull in the ones
 *              that fit. The coral hub "მომიტანე" stirs them and one lands on the plate. Matching,
 *              picking and "who pays" reuse lib/spin.ts and lib/table.ts, so the rules stay in one place.
 */
import { useMemo, useState } from "react";
import Image from "next/image";
import { DISHES, type Dish } from "@/lib/catalog.ts";
import { dishImage } from "@/lib/cutouts.ts";
import { DEFAULT_FILTERS, NO_PREFS, isAllowed, spin, SpinError, type Filters, type Mood, type Prefs, type SpinContext, type Taste, type Diet, type Win } from "@/lib/spin.ts";
import { SITUATIONS, applySituation, type SituationId } from "@/lib/situations.ts";
import { TABLE_MAX, addGuest, removeGuest, renameGuest, payerSteps } from "@/lib/table.ts";
import { HeroRays } from "./FigmaShaders";
import { Badge12 } from "./Badge12";

/** More than four filters empties the ring too often and stops feeling like a choice. */
export const MAX_ACTIVE = 4;
/** How many dishes the ring shows at once: enough to feel like a choice, few enough to read. */
const RING = 12;

type Chip =
  | { kind: "situation"; id: SituationId; label: string }
  | { kind: "taste"; id: Taste; label: string }
  | { kind: "diet"; id: Diet; label: string };

const CHIPS: Chip[] = [
  ...SITUATIONS.map((s) => ({ kind: "situation" as const, id: s.id, label: s.label })),
  { kind: "taste", id: "spicy", label: "ცხარე" },
  { kind: "taste", id: "georgian", label: "ქართული" },
  { kind: "taste", id: "light", label: "მსუბუქი" },
  { kind: "taste", id: "sweet", label: "ტკბილი" },
  { kind: "diet", id: "vegetarian", label: "ვეგეტარიანული" },
];

/** A fixed shuffle (hash of the slug), so each filter set shows a varied but stable dozen. */
const ORDER = [...DISHES].sort((x, y) => hash(x.slug) - hash(y.slug)).map((d) => d.slug);
function hash(t: string): number { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

type Phase = { kind: "idle" } | { kind: "stirring"; dish: Dish } | { kind: "landed"; dish: Dish };
type Step = "who" | "friends" | "veto" | "ready" | "pay";
type Payer = { lit: number; done: boolean } | null;

/** What the hero hands to the page: the dish and who eats it (one name = alone). null = nothing picked. */
export type HeroPick = { dish: Dish; names: string[] } | null;

type Props = {
  prefs?: Prefs;             // the quiz persona's soft weights
  hidden?: string[];         // "არ მიყვარს" + "დღეს არა": never on the ring
  history?: Win[];
  onPick?: (p: HeroPick) => void;
  onWhere?: () => void;      // "სად შეჭამ?" → the next section
  onDetails?: (d: Dish) => void;
};

export function HeroField({ prefs = NO_PREFS, hidden = NONE, history = NO_WINS, onPick, onWhere, onDetails }: Props) {
  const [situation, setSituation] = useState<SituationId | null>(null);
  const [tastes, setTastes] = useState<Taste[]>([]);
  const [diet, setDiet] = useState<Diet[]>([]);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [step, setStep] = useState<Step>("who");
  const [names, setNames] = useState<string[]>(["შენ", "სტუმარი 2"]);
  const [vetoed, setVetoed] = useState<number[]>([]);      // seats that already said "არა"
  const [turnedDown, setTurnedDown] = useState<string[]>([]);
  const [payer, setPayer] = useState<Payer>(null);

  const picked: Chip[] = CHIPS.filter((c) =>
    c.kind === "situation" ? c.id === situation : c.kind === "taste" ? tastes.includes(c.id) : diet.includes(c.id));
  const full = picked.length >= MAX_ACTIVE;

  const ctx = useMemo<SpinContext>(() => {
    const base: { filters: Filters; mood: Mood | null } = situation
      ? applySituation(SITUATIONS.find((s) => s.id === situation)!)
      : { filters: DEFAULT_FILTERS, mood: null };
    const filters: Filters = { ...base.filters, tastes: [...new Set([...base.filters.tastes, ...tastes])], diet };
    return { filters, now: new Date(), excluded: [...hidden, ...turnedDown], random: false, available: null, prefs, mood: base.mood, history };
  }, [situation, tastes, diet, hidden, turnedDown, prefs, history]);

  const fits = useMemo(() => new Set(DISHES.filter((d) => isAllowed(d, ctx)).map((d) => d.slug)), [ctx]);
  const tooFew = fits.size < 3;
  const winner = phase.kind === "idle" ? null : phase.dish;
  // the dozen on the ring; the winner always keeps a seat
  const shown = useMemo(() => {
    const ring = ORDER.filter((slug) => fits.has(slug)).slice(0, RING);
    if (winner && !ring.includes(winner.slug)) { if (ring.length < RING) ring.push(winner.slug); else ring[RING - 1] = winner.slug; }
    return ring;
  }, [fits, winner]);

  function toggle(c: Chip) {
    if (c.kind === "situation") setSituation((s) => (s === c.id ? null : c.id));
    else if (c.kind === "taste") setTastes((t) => (t.includes(c.id) ? t.filter((x) => x !== c.id) : [...t, c.id]));
    else setDiet((t) => (t.includes(c.id) ? t.filter((x) => x !== c.id) : [...t, c.id]));
  }

  /** Stir and land one dish for `table`. Returns false when too few dishes are left to make it a choice. */
  function bring(table: string[], extra: string[] = []): boolean {
    let r;
    try { r = spin(DISHES, { ...ctx, excluded: [...ctx.excluded, ...extra] }, Math.random); }
    catch (e) { if (e instanceof SpinError) return false; throw e; }   // anything else is a bug: let it surface
    const dish = r.wheel[r.winnerIndex];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPhase({ kind: "stirring", dish });
    window.setTimeout(() => { setPhase({ kind: "landed", dish }); onPick?.({ dish, names: table }); }, calm ? 0 : 1500);
    return true;
  }

  function start() { setStep("who"); setVetoed([]); setTurnedDown([]); setPayer(null); bring(["შენ"]); }
  function restart() { setPhase({ kind: "idle" }); setStep("who"); setVetoed([]); setTurnedDown([]); setPayer(null); onPick?.(null); }
  function settle(table: string[]) { if (phase.kind === "landed") onPick?.({ dish: phase.dish, names: table }); }
  function veto(seat: number) {
    if (phase.kind !== "landed") return;
    const slug = phase.dish.slug;
    if (!bring(names, [slug])) return;                // nothing left to offer: keep the current dish
    setTurnedDown((x) => [...x, slug]);
    setVetoed((v) => [...v, seat]);
  }
  function whoPays() {
    const steps = payerSteps(names.length, Math.random);
    let t = 0;
    setPayer({ lit: steps[0].index, done: false });
    steps.forEach((s, k) => { t += s.delay; window.setTimeout(() => setPayer({ lit: s.index, done: k === steps.length - 1 }), t); });
  }

  const order = picked.map((c) => c.label).join(" · ");

  return (
    <section id="wheel" className="hf12" aria-labelledby="hf12-title">
      {/* Figma's ground and pieces: two clouds (slowly drifting), Hermes, the coral badge */}
      <div className="hf12__clouds hf12__clouds--l" aria-hidden="true"><Image src="/collage/clouds-soft.webp" alt="" width={1600} height={406} sizes="900px" /></div>
      <div className="hf12__clouds hf12__clouds--r" aria-hidden="true"><Image src="/collage/clouds-soft.webp" alt="" width={1600} height={406} sizes="1098px" /></div>
      <Image className="hf12__hermes" src="/collage/hermes.webp" alt="" aria-hidden="true" width={888} height={1519} sizes="256px" />
      <Badge12 className="hf12__badge" words="დაატრიალე · აირჩიე · შეჭამე · " around arrow="down" href="#paths" label="ადგილებზე გადასვლა" />

      <div className={`hf12__stage hf12--${phase.kind}${step === "pay" ? " hf12--pay" : ""}`}>
        <div className="hf12__scene">
          <HeroRays />
          <div className="hf12__field" aria-hidden="true">
            {DISHES.map((d) => {
              const seat = shown.indexOf(d.slug);
              const angle = seat < 0 ? 0 : (360 / shown.length) * seat - 90;
              return (
                <span key={d.slug} className={`hf12__dish${seat >= 0 ? " is-on" : ""}${winner?.slug === d.slug ? " is-winner" : ""}`}
                  style={{ ["--a" as string]: `${angle}deg` }}>
                  <Image src={dishImage(d.slug).src} alt="" width={384} height={384} sizes="(max-width: 760px) 56px, 96px" loading={seat >= 0 ? "eager" : "lazy"} />
                </span>
              );
            })}
          </div>

          {/* white porcelain; your order is written round the rim, the coral hub is the button */}
          <div className="hf12__plate">
            {order && phase.kind === "idle" && (
              <svg className="hf12__rim" viewBox="0 0 200 200" aria-hidden="true">
                {/* starts at the bottom and runs clockwise, so 50% is the top and the words read upright */}
                <defs><path id="hf12-rim" d="M100 184 a84 84 0 1 1 0 -168 a84 84 0 1 1 0 168" /></defs>
                <text><textPath href="#hf12-rim" startOffset="50%" textAnchor="middle">{order}</textPath></text>
              </svg>
            )}
            {phase.kind === "idle" && (
              <button type="button" className="hf12__hub" onClick={start} disabled={tooFew}>მომიტანე</button>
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

        <div className="hf12__below">
          <h1 id="hf12-title" className="sr-only">რა ვჭამოთ? აირჩიე ფილტრები და დააჭირე „მომიტანე“</h1>
          {phase.kind === "idle" ? (
            <>
              <div className="hf12__chips" role="group" aria-label={`ფილტრები, მაქსიმუმ ${MAX_ACTIVE}`}>
                {CHIPS.map((c) => {
                  const on = picked.includes(c);
                  const locked = full && !on && !(c.kind === "situation" && situation);   // a situation swaps, it never adds
                  return <button key={`${c.kind}-${c.id}`} type="button" className="hf12__chip" aria-pressed={on} disabled={locked} onClick={() => toggle(c)}>{c.label}</button>;
                })}
              </div>
              <p className="hf12__count" aria-live="polite">
                {tooFew ? "ცოტა კერძი დარჩა: მოხსენი ერთი ფილტრი." : `${fits.size} კერძი ერგება · ფილტრი ${picked.length}/${MAX_ACTIVE}`}
              </p>
            </>
          ) : phase.kind === "stirring" ? (
            <p className="hf12__count" aria-live="polite">ვურევთ…</p>
          ) : (
            <After dish={phase.dish} step={step} setStep={setStep} names={names} setNames={setNames} vetoed={vetoed} onVeto={veto}
              payer={payer} onPay={whoPays} onSettle={settle} onAgain={() => bring(["შენ"], [phase.dish.slug])} onRestart={restart}
              onWhere={onWhere} onDetails={onDetails} />
          )}
        </div>
      </div>
    </section>
  );
}

const NONE: string[] = [];
const NO_WINS: Win[] = [];

type AfterProps = {
  dish: Dish; step: Step; setStep: (s: Step) => void; names: string[]; setNames: (n: string[]) => void;
  vetoed: number[]; onVeto: (seat: number) => void; payer: Payer; onPay: () => void; onSettle: (table: string[]) => void;
  onAgain: () => void; onRestart: () => void; onWhere?: () => void; onDetails?: (d: Dish) => void;
};

/** Everything after the pick, centred under the dish: one question at a time. */
function After(p: AfterProps) {
  const img = dishImage(p.dish.slug);
  const where = p.onWhere && <button type="button" className="hf12__go" onClick={p.onWhere}>სად შეჭამ? ↓</button>;
  return (
    <>
      <div className="hf12__picked">
        <h2 className="hf12__dishname">{p.dish.name}</h2>
        {img.real && <p className="hf12__credit">ფოტო: <a href={img.source} target="_blank" rel="noopener noreferrer">{img.author}</a>, {img.license}</p>}
      </div>

      {p.step === "who" && (
        <>
          <div className="hf12__row">
            <button type="button" className="hf12__btn" onClick={() => { p.onSettle(["შენ"]); p.setStep("ready"); }}>მარტო ვჭამ</button>
            <button type="button" className="hf12__btn" onClick={() => p.setStep("friends")}>მეგობრებთან ერთად</button>
          </div>
          <p className="hf12__links">
            <button type="button" className="hf12__link" onClick={p.onAgain}>სხვა მომიტანე</button>
            {p.onDetails && <button type="button" className="hf12__link" onClick={() => p.onDetails!(p.dish)}>კერძის ბარათი</button>}
          </p>
        </>
      )}

      {p.step === "friends" && (
        <>
          <p className="hf12__ask">ვინ ზის სუფრასთან?</p>
          <ul className="hf12__names">
            {p.names.map((n, i) => (
              <li key={`${i}-${n}`}>
                <input aria-label={`სტუმარი ${i + 1}`} defaultValue={n} maxLength={20}
                  onBlur={(e) => p.setNames(renameGuest(p.names, i, e.currentTarget.value))} />
                {i > 0 && <button type="button" className="hf12__x" aria-label={`${n} წაშალე`} onClick={() => p.setNames(removeGuest(p.names, i))}>×</button>}
              </li>
            ))}
            {p.names.length < TABLE_MAX && <li><button type="button" className="hf12__link" onClick={() => p.setNames(addGuest(p.names))}>+ დაამატე</button></li>}
          </ul>
          <button type="button" className="hf12__go" onClick={() => { p.onSettle(p.names); p.setStep("veto"); }}>გაგრძელება</button>
        </>
      )}

      {p.step === "veto" && (
        <>
          <p className="hf12__ask">ყველას ერთი „არა“ აქვს: მაშინ ახალი კერძი მოვა.</p>
          <ul className="hf12__votes">
            {p.names.map((n, i) => (
              <li key={i}>
                <span>{n}</span>
                <button type="button" className="hf12__no" disabled={p.vetoed.includes(i)} onClick={() => p.onVeto(i)}>{p.vetoed.includes(i) ? "უკვე თქვა" : "არა"}</button>
              </li>
            ))}
          </ul>
          <button type="button" className="hf12__go" onClick={() => p.setStep("ready")}>ყველა თანახმაა</button>
        </>
      )}

      {p.step === "ready" && (
        <>
          <div className="hf12__row">
            {where}
            {p.names.length > 1 && <button type="button" className="hf12__btn" onClick={() => p.setStep("pay")}>ვინ გადაიხდის?</button>}
          </div>
          <p className="hf12__links"><button type="button" className="hf12__link" onClick={p.onRestart}>თავიდან</button></p>
        </>
      )}

      {p.step === "pay" && (
        <>
          <p className="hf12__ask" aria-live="polite">
            {p.payer?.done ? `დღეს ${p.names[p.payer.lit]} იხდის` : p.payer ? "სახელები ტრიალებს…" : "სახელები თეფშის ირგვლივ დატრიალდება და ერთზე გაჩერდება."}
          </p>
          <div className="hf12__row">
            {(!p.payer || p.payer.done) && <button type="button" className="hf12__btn" onClick={p.onPay}>{p.payer ? "კიდევ ერთხელ" : "დაატრიალე"}</button>}
            {p.payer?.done && where}
          </div>
          <p className="hf12__links"><button type="button" className="hf12__link" onClick={p.onRestart}>თავიდან</button></p>
        </>
      )}
    </>
  );
}
