"use client";
/**
 * File:        components/HeroField.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Jarmelishvili
 * Date:        2026-12-27
 * Version:     2026-12-27: speaks English under /en (components/Lang.tsx). 1.5 — the light rays stay behind the filters (they lay over them and washed them out);
 *              the thin lines stop before each dish; more air under the ring.
 *              1.4 — Sandro's Figma pass (412:3): the coral badge is the plate's hub (the separate
 *              badge, the coral rim ring and the "მომიტანე" disc are gone); filters sit in two rows —
 *              "ფილტრი" (opens every filter) + "+ მეგობრები", then the quick ones (4 on desktop, 2 + "+N"
 *              on a phone); the photo credit moved to the privacy page's sources list.
 *              v1.3 — quynh.moe techniques in our style: a thin line from the hub to every dish (the
 *              reference's radial clock), the order text slowly travels round the rim (its curved
 *              kinetic type), and the dish name rolls like a slot column before it lands.
 *              v1.2 — fewer words: no hint line alone, the table line is just names / „არა“ · N / "X იხდის".
 *              v1.1 — simpler: six filters, guests set before the pick (one "+ მეგობრები" chip), and every
 *              step after the pick shows exactly two buttons in Sandro's Figma style (primary coral,
 *              secondary outline); no underlined text links. Tapping the dish on the plate goes back
 *              to the filters. Who-says-no is one shared count ("არა, სხვა · 2"), not a row per person.
 *              v1.0 — the home hero. Plate and filter are one object: the filters sit right under the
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
import { useT } from "./Lang";

/** More than four filters empties the ring too often and stops feeling like a choice. */
export const MAX_ACTIVE = 4;
/** How many dishes the ring shows at once: enough to feel like a choice, few enough to read. */
const RING = 12;
/** Filters shown before "ფილტრი" opens the rest (Sandro's Figma: four on desktop, two on a phone). */
const QUICK_DESKTOP = 4;
const QUICK_PHONE = 2;

type Chip =
  | { kind: "situation"; id: SituationId; label: string }
  | { kind: "taste"; id: Taste; label: string }
  | { kind: "diet"; id: Diet; label: string };

const CHIPS: Chip[] = [
  ...SITUATIONS.map((s) => ({ kind: "situation" as const, id: s.id, label: s.label })),
  { kind: "taste", id: "spicy", label: "ცხარე" },
  { kind: "taste", id: "georgian", label: "ქართული" },
  { kind: "diet", id: "vegetarian", label: "ვეგეტარიანული" },
];

/** A fixed shuffle (hash of the slug), so each filter set shows a varied but stable dozen. */
const ORDER = [...DISHES].sort((x, y) => hash(x.slug) - hash(y.slug)).map((d) => d.slug);
function hash(t: string): number { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

type Phase = { kind: "idle" } | { kind: "stirring"; dish: Dish } | { kind: "landed"; dish: Dish };
type Step = "pick" | "agreed" | "pay";   // pick: the table may still say "არა"; agreed: go / who pays
type Payer = { lit: number; done: boolean } | null;

/** What the hero hands to the page: the dish and who eats it (one name = alone). null = nothing picked. */
export type HeroPick = { dish: Dish; names: string[] } | null;

type Props = {
  prefs?: Prefs;             // the quiz persona's soft weights
  hidden?: string[];         // "არ მიყვარს" + "დღეს არა": never on the ring
  history?: Win[];
  onPick?: (p: HeroPick) => void;
  onWhere?: () => void;      // "სად შეჭამ?" → the next section
};

export function HeroField({ prefs = NO_PREFS, hidden = NONE, history = NO_WINS, onPick, onWhere }: Props) {
  const { t } = useT();
  const [situation, setSituation] = useState<SituationId | null>(null);
  const [tastes, setTastes] = useState<Taste[]>([]);
  const [diet, setDiet] = useState<Diet[]>([]);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [step, setStep] = useState<Step>("pick");
  const [names, setNames] = useState<string[]>([t("შენ")]);  // one name = eating alone
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [allOpen, setAllOpen] = useState(false);          // "ფილტრი": every filter, not only the quick ones
  const [noLeft, setNoLeft] = useState(0);                 // "არა"s the table still has (one each, minus you)
  const [turnedDown, setTurnedDown] = useState<string[]>([]);
  const [payer, setPayer] = useState<Payer>(null);

  const picked: Chip[] = CHIPS.filter((c) =>
    c.kind === "situation" ? c.id === situation : c.kind === "taste" ? tastes.includes(c.id) : diet.includes(c.id));
  const full = picked.length >= MAX_ACTIVE;
  /** chips a phone keeps behind "+N" (the ones already on always show) */
  const phoneHidden = CHIPS.filter((c, i) => i >= QUICK_PHONE && !picked.includes(c)).length;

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

  function start() { setStep("pick"); setNoLeft(names.length); setTurnedDown([]); setPayer(null); setGuestsOpen(false); setAllOpen(false); bring(names); }
  function backToFilters() { setPhase({ kind: "idle" }); setStep("pick"); setTurnedDown([]); setPayer(null); onPick?.(null); }
  /** "არა, სხვა": alone it is free; at a table each person has one, shared as a count. */
  function another() {
    if (phase.kind !== "landed") return;
    const slug = phase.dish.slug;
    if (!bring(names, [slug])) return;                // nothing left to offer: keep the current dish
    setTurnedDown((x) => [...x, slug]);
    if (names.length > 1) setNoLeft((n) => n - 1);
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
      {/* Figma's ground and pieces: two clouds (slowly drifting) and Hermes, who rises when a dish lands */}
      <div className="hf12__clouds hf12__clouds--l" aria-hidden="true"><Image src="/collage/clouds-soft.webp" alt="" width={1600} height={406} sizes="900px" /></div>
      <div className="hf12__clouds hf12__clouds--r" aria-hidden="true"><Image src="/collage/clouds-soft.webp" alt="" width={1600} height={406} sizes="1098px" /></div>
      <Image className="hf12__hermes" src="/collage/hermes.webp" alt="" aria-hidden="true" width={888} height={1519} sizes="256px" />

      <div className={`hf12__stage hf12--${phase.kind}${step === "pay" ? " hf12--pay" : ""}`}>
        <div className="hf12__scene">
          <HeroRays />
          {/* quynh.moe's radial clock lines: from the plate's rim to just before each dish; they redraw when the ring changes */}
          <svg className="hf12__rays14" viewBox="-100 -100 200 200" aria-hidden="true" key={shown.join()}>
            {shown.map((slug, i) => {
              const a = ((360 / shown.length) * i - 90) * Math.PI / 180;
              return <line key={slug} x1={Math.cos(a) * 62} y1={Math.sin(a) * 62} x2={Math.cos(a) * 69} y2={Math.sin(a) * 69} style={{ ["--i" as string]: i }} />;
            })}
          </svg>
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

          {/* white porcelain; your order is written round the rim, the coral badge in the middle is the button */}
          <div className="hf12__plate">
            {order && phase.kind === "idle" && (
              <svg className="hf12__rim" viewBox="0 0 200 200" aria-hidden="true">
                {/* starts at the bottom and runs clockwise, so 50% is the top and the words read upright */}
                <defs><path id="hf12-rim" d="M100 184 a84 84 0 1 1 0 -168 a84 84 0 1 1 0 168" /></defs>
                <text><textPath href="#hf12-rim" startOffset="50%" textAnchor="middle">{order}
                  <animate attributeName="startOffset" values="50%;54%;46%;50%" dur="9s" repeatCount="indefinite" />
                </textPath></text>
              </svg>
            )}
            {phase.kind === "idle" && (
              <Badge12 className="hf12__hub14" words={t("დაატრიალე · აირჩიე · შეჭამე · ")} around arrow="down" label={t("მომიტანე: დაატრიალე და აირჩიე კერძი")} onClick={start} disabled={tooFew} />
            )}
            {phase.kind === "landed" && step !== "pay" && (
              <button type="button" className="hf12__back" onClick={backToFilters} aria-label={t("ფილტრებზე დაბრუნება")} />
            )}
            {step === "pay" && (
              <ol className="hf12__seats" aria-label={t("ვინ ზის სუფრასთან")}>
                {names.map((n, i) => (
                  <li key={i} style={{ ["--i" as string]: i, ["--n" as string]: names.length }}
                    className={payer?.lit === i ? (payer.done ? "is-payer" : "is-lit") : undefined}>{n}</li>
                ))}
              </ol>
            )}
          </div>
        </div>

        <div className="hf12__below">
          <h1 id="hf12-title" className="sr-only">{t("რა ვჭამოთ? აირჩიე ფილტრები და დააჭირე „მომიტანე“")}</h1>
          {phase.kind === "idle" ? (
            <>
              {/* two rows: what opens things (every filter / friends), then the quick filters */}
              <div className="hf12__chips14">
                <div className="hf12__tools">
                  <button type="button" className="hf12__chip hf12__chip--guests" aria-expanded={allOpen} aria-controls="hf12-filters" onClick={() => setAllOpen((o) => !o)}>
                    {picked.length ? t("ფილტრი · {n}", { n: picked.length }) : t("ფილტრი")}
                  </button>
                  <button type="button" className="hf12__chip hf12__chip--guests" aria-expanded={guestsOpen} onClick={() => setGuestsOpen((o) => !o)}>
                    {names.length > 1 ? t("სუფრა · {n}", { n: names.length }) : t("+ მეგობრები")}
                  </button>
                </div>
                <div id="hf12-filters" className={`hf12__chips${allOpen ? " is-open" : ""}`} role="group" aria-label={t("ფილტრები, მაქსიმუმ {n}", { n: MAX_ACTIVE })}>
                  {CHIPS.map((c, i) => {
                    const on = picked.includes(c);
                    const locked = full && !on && !(c.kind === "situation" && situation);   // a situation swaps, it never adds
                    // beyond the quick ones a chip waits behind "ფილტრი"/"+N" — unless it is on, so you always see what you chose
                    const extra = on ? undefined : i >= QUICK_DESKTOP ? "d" : i >= QUICK_PHONE ? "m" : undefined;
                    return <button key={`${c.kind}-${c.id}`} type="button" className="hf12__chip" data-extra={extra} aria-pressed={on} disabled={locked} onClick={() => toggle(c)}>{t(c.label)}</button>;
                  })}
                  {phoneHidden > 0 && !allOpen && (
                    <button type="button" className="hf12__chip hf12__more" onClick={() => setAllOpen(true)} aria-label={t("კიდევ {n} ფილტრი", { n: phoneHidden })}>+{phoneHidden}</button>
                  )}
                </div>
              </div>
              {guestsOpen && <Guests names={names} setNames={setNames} />}
              <p className="hf12__count" aria-live="polite">
                {tooFew ? t("ცოტა კერძი დარჩა: მოხსენი ერთი ფილტრი.") : t("{n} კერძი ერგება", { n: fits.size })}
              </p>
            </>
          ) : phase.kind === "stirring" ? (
            // the reference's rolling column: the names on the ring roll past and stop on the one that lands
            <div className="hf12__slot" aria-live="polite" aria-label={t("ვურევთ")}>
              <span style={{ ["--n" as string]: shown.length }}>
                {[...shown.filter((x) => x !== phase.dish.slug), phase.dish.slug].map((slug) => <b key={slug}>{t(DISHES.find((d) => d.slug === slug)!.name)}</b>)}
              </span>
            </div>
          ) : (
            <After dish={phase.dish} step={step} names={names} noLeft={noLeft} payer={payer}
              onAnother={another} onAgree={() => setStep("agreed")} onPay={() => { setStep("pay"); whoPays(); }} onWhere={onWhere} />
          )}
        </div>
      </div>
    </section>
  );
}

const NONE: string[] = [];
const NO_WINS: Win[] = [];

/** Who sits at the table: the first seat is you, the rest you name. Pure state, no buttons beyond × and +. */
function Guests({ names, setNames }: { names: string[]; setNames: (n: string[]) => void }) {
  const { t } = useT();
  const words = { you: t("შენ"), guest: t("სტუმარი") };
  return (
    <ul className="hf12__names" aria-label={t("ვინ ზის სუფრასთან")}>
      {names.map((n, i) => (
        <li key={`${i}-${n}`}>
          {i === 0 ? <span>{n}</span> : (
            <>
              <input aria-label={t("სტუმარი {n}", { n: i + 1 })} defaultValue={n} maxLength={20}
                onBlur={(e) => setNames(renameGuest(names, i, e.currentTarget.value, words))} />
              <button type="button" className="hf12__x" aria-label={t("{name} წაშალე", { name: n })} onClick={() => setNames(removeGuest(names, i))}>×</button>
            </>
          )}
        </li>
      ))}
      {names.length < TABLE_MAX && (
        <li className="hf12__add"><button type="button" aria-label={t("დაამატე სტუმარი")} onClick={() => setNames(addGuest(names, words))}>+</button></li>
      )}
    </ul>
  );
}

type AfterProps = {
  dish: Dish; step: Step; names: string[]; noLeft: number; payer: Payer;
  onAnother: () => void; onAgree: () => void; onPay: () => void; onWhere?: () => void;
};

/** After the pick: one line of context and exactly two buttons, primary (coral) and secondary (outline). */
function After(p: AfterProps) {
  const { t } = useT();
  const table = p.names.length > 1;
  const where = <button type="button" className="btn9" onClick={p.onWhere} disabled={!p.onWhere}>{t("სად შეჭამ?")}</button>;

  let line: string; let primary: React.ReactNode; let secondary: React.ReactNode;
  if (!table) {
    line = "";
    primary = where;
    secondary = <button type="button" className="btn9 btn9--light" onClick={p.onAnother}>{t("სხვა კერძი")}</button>;
  } else if (p.step === "pick") {
    line = p.noLeft > 0 ? t("„არა“ · {n}", { n: p.noLeft }) : t("„არა“ აღარ დარჩა");
    primary = <button type="button" className="btn9" onClick={p.onAgree}>{t("ყველა თანახმაა")}</button>;
    secondary = <button type="button" className="btn9 btn9--light" onClick={p.onAnother} disabled={p.noLeft === 0}>{t("არა, სხვა")}</button>;
  } else {
    line = p.payer?.done ? t("{name} იხდის", { name: p.names[p.payer.lit] }) : p.payer ? "…" : p.names.join(" · ");
    primary = where;
    secondary = <button type="button" className="btn9 btn9--light" onClick={p.onPay} disabled={!!p.payer && !p.payer.done}>{p.payer ? t("კიდევ ერთხელ") : t("ვინ გადაიხდის?")}</button>;
  }

  return (
    <>
      <div className="hf12__picked">
        <h2 className="hf12__dishname">{t(p.dish.name)}</h2>
      </div>
      {line && <p className="hf12__ask" aria-live="polite">{line}</p>}
      <div className="hf12__row">{primary}{secondary}</div>
    </>
  );
}
