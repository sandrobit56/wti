"use client";
/**
 * File:        components/Home.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-18
 * Version:     v1.1 — the hero no longer opens the dish card (two buttons per step); quiz and gallery still do.
 *              v1.0 — replaces Randomizer.tsx (the wheel). The hero is <HeroField/>; its pick flows into
 *              "სად შეჭამ?" (dish + who eats), the quiz persona and the "არ მიყვარს" / "დღეს არა" lists flow
 *              back into the hero. Same storage key and shape as before, so nobody loses their settings.
 * Description: The home page's client app: hero → places → persona → critics, plus the sheets they open
 *              (dish card, quiz, persona gallery, place picker). Owns only what crosses sections.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { DISHES, type Dish } from "@/lib/catalog.ts";
import { DEFAULT_FILTERS, normalizeFilters, pickVariants, NO_PREFS, type Filters, type Prefs, type SpinContext, type Win } from "@/lib/spin.ts";
import { NEIGHBORHOODS, RADII_KM, type RadiusKm } from "@/lib/places.ts";
import { PERSONAS } from "@/lib/personas.ts";
import { applyQuiz, scoreQuiz } from "@/lib/quiz.ts";
import { coarse } from "@/lib/security.ts";
import { MY_LOCATION, type Place } from "./FilterPanel";
import { AccountProvider, useAccount } from "./account/AccountProvider";
import { HeroField, type HeroPick } from "./HeroField";
import { Paths } from "./Paths";
import { PersonaSection } from "./PersonaSection";
import { PersonaGallery } from "./PersonaGallery";
import { Quiz } from "./Quiz";
import { ResultModal } from "./ResultModal";
import { JoinCritics } from "./JoinCritics";
import { Sheet } from "./Sheet";

const KEY = "wti:v2";   // unchanged from the wheel era: old settings keep working
const DAY_MS = 24 * 60 * 60 * 1000;
const HISTORY_MAX = 30;

type Stored = { filters: Filters; place: Place | null; radius: RadiusKm; notToday: Record<string, number>; quizAnswers?: string[] | null; never?: string[]; history?: Win[] };

function load(): Stored | null {
  try { const raw = localStorage.getItem(KEY); return raw ? (JSON.parse(raw) as Stored) : null; }
  catch { return null; }   // private mode / corrupted value → start clean
}
function save(s: Stored) {
  // Privacy: a GPS position is never written to disk — only chosen neighbourhoods are remembered.
  const safe = s.place?.label === MY_LOCATION ? { ...s, place: null } : s;
  try { localStorage.setItem(KEY, JSON.stringify(safe)); } catch { /* storage unavailable: app still works */ }
}
function initial() {
  const s = load();
  const now = Date.now();
  return {
    filters: normalizeFilters(s?.filters),
    place: s?.place ?? null,
    radius: s?.radius ?? 2,
    notToday: Object.fromEntries(Object.entries(s?.notToday ?? {}).filter(([, until]) => until > now)),
    quizAnswers: s?.quizAnswers ?? null,
    never: s?.never ?? [],
    history: s?.history ?? [],
  };
}
/** Stored answers → soft prefs. Answers from an older quiz version are dropped (the user just sees no persona). */
function prefsFrom(answers: string[] | null): Prefs {
  if (!answers) return NO_PREFS;
  try { return applyQuiz(scoreQuiz(answers)).prefs; } catch { return NO_PREFS; }
}

export function Home() {
  return <AccountProvider><App /></AccountProvider>;
}

function App() {
  const account = useAccount();
  const [init] = useState(initial);
  const [place, setPlace] = useState<Place | null>(init.place);
  const [radius, setRadius] = useState<RadiusKm>(init.radius);
  const [notToday, setNotToday] = useState<Record<string, number>>(init.notToday);
  const [never, setNever] = useState<string[]>(init.never);
  const [history, setHistory] = useState<Win[]>(init.history);
  const [quizAnswers, setQuizAnswers] = useState<string[] | null>(init.quizAnswers);
  const [pick, setPick] = useState<HeroPick>(null);
  const [card, setCard] = useState<Dish | null>(null);         // the dish card (ResultModal)
  const [quizOpen, setQuizOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [placeOpen, setPlaceOpen] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);
  const pathsRef = useRef<HTMLDivElement>(null);

  // a new device: the account's quiz answers stand in for the missing local ones (local wins if both exist)
  const answers = quizAnswers ?? account.state?.persona ?? null;
  const prefs = useMemo(() => prefsFrom(answers), [answers]);
  const persona = prefs.persona ? PERSONAS[prefs.persona] : null;
  const hidden = useMemo(() => [...Object.keys(notToday), ...never], [notToday, never]);

  useEffect(() => { save({ filters: DEFAULT_FILTERS, place, radius, notToday, quizAnswers, never, history }); }, [place, radius, notToday, quizAnswers, never, history]);
  // "/#paths" from another page: the sections render client-side, after the browser looked for the anchor
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const raf = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: "instant", block: "start" }));
    return () => cancelAnimationFrame(raf);
  }, []);

  const toHero = () => heroRef.current?.scrollIntoView({ behavior: "smooth" });
  const toPaths = () => pathsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  function onPick(p: HeroPick) {
    // a new dish is a pick; the same dish again (the table changed) is not
    if (p && p.dish.slug !== pick?.dish.slug) {
      setHistory((h) => [...h, { slug: p.dish.slug, at: Date.now() }].slice(-HISTORY_MAX));
      account.record([{ slug: p.dish.slug, kind: "pick", at: Date.now() }]);
    }
    setPick(p);
  }
  function openDish(slug: string) {
    const d = DISHES.find((x) => x.slug === slug);
    if (!d) throw new Error(`openDish: unknown dish ${slug}`);
    setCard(d);
  }
  function hideDish(kind: "skip" | "never") {
    if (!card) return;
    const slug = card.slug;
    if (kind === "skip") setNotToday((n) => ({ ...n, [slug]: Date.now() + DAY_MS }));
    else setNever((n) => (n.includes(slug) ? n : [...n, slug]));
    account.record([{ slug, kind, at: Date.now() }]);
    setCard(null);
    toHero();
  }
  function applyPersona(answers: string[]) {
    setQuizAnswers(answers);
    account.persona(answers);
    setQuizOpen(false);
    toHero();
  }

  // the dish card's "versions" use the persona's weights over the default filters
  const cardCtx: SpinContext = { filters: DEFAULT_FILTERS, now: new Date(), excluded: hidden, random: false, available: null, prefs, mood: null, history };
  const names = pick?.names ?? [];

  return (
    <>
      <div ref={heroRef}>
        <HeroField prefs={prefs} hidden={hidden} history={history} onPick={onPick} onWhere={toPaths} />
      </div>

      {card && (
        <ResultModal
          dish={card} place={place} radius={radius} why={[]}
          pickVersions={(n) => pickVariants(card, cardCtx, Math.random, n)}
          onClose={() => setCard(null)} onAgain={() => { setCard(null); toHero(); }}
          onNotToday={() => hideDish("skip")} onNever={() => hideDish("never")}
          onPickPlace={() => { setCard(null); setPlaceOpen(true); }}
        />
      )}
      {placeOpen && <PlaceSheet place={place} radius={radius} onPlace={setPlace} onRadius={setRadius} onClose={() => setPlaceOpen(false)} />}
      {quizOpen && <Quiz onClose={() => setQuizOpen(false)} onApply={applyPersona} onResult={setQuizAnswers} onDish={(slug) => { setQuizOpen(false); openDish(slug); }} />}

      <div className="chapter chapter--cream chapter--plain chapter--blush9">
        <div ref={pathsRef} className="paths-anchor">
          <Paths
            dish={pick?.dish ?? null} table={null} place={place} radius={radius} onPickPlace={() => setPlaceOpen(true)}
            group={pick && names.length > 1 ? { dishes: names, summary: `${names.length} ადამიანი, ერთი სუფრა — ${pick.dish.name}`, searchTerm: null } : null}
            onSpin={toHero}
          />
        </div>
      </div>
      <div className="chapter chapter--plain chapter--dots">
        <PersonaSection persona={persona} onStart={() => setQuizOpen(true)} onGallery={() => setGalleryOpen(true)} />
        {galleryOpen && <PersonaGallery current={prefs.persona} onClose={() => setGalleryOpen(false)} onStart={() => { setGalleryOpen(false); setQuizOpen(true); }} onDish={(slug) => { setGalleryOpen(false); openDish(slug); }} />}
      </div>
      <div className="chapter chapter--plain chapter--paper">
        <JoinCritics />
      </div>
    </>
  );
}

/** Where you are: a neighbourhood or your (coarsened, never stored) location, and how far you'd go. */
function PlaceSheet({ place, radius, onPlace, onRadius, onClose }: {
  place: Place | null; radius: RadiusKm; onPlace: (p: Place | null) => void; onRadius: (r: RadiusKm) => void; onClose: () => void;
}) {
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  function locate() {
    if (!("geolocation" in navigator)) { setError("ბრაუზერს ლოკაცია არ აქვს. აირჩიე უბანი."); return; }
    setLocating(true); setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLocating(false); onPlace({ label: MY_LOCATION, center: coarse({ lat: pos.coords.latitude, lng: pos.coords.longitude }), wolt: null }); onClose(); },
      (err) => {
        setLocating(false);
        setError(err.code === err.PERMISSION_DENIED ? "ლოკაციაზე წვდომა დაბლოკილია. ჩართე ბრაუზერის პარამეტრებში ან აირჩიე უბანი." : "ლოკაცია ვერ მივიღე. სცადე თავიდან ან აირჩიე უბანი.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }
  return (
    <Sheet className="place-sheet" labelledBy="place-title" onClose={onClose} top={<h2 id="place-title">სად ხარ?</h2>}>
      <div className="place12">
        <button type="button" className="place12__me" onClick={locate} disabled={locating}>{locating ? "ვეძებ…" : "ჩემი ლოკაცია"}</button>
        {error && <p className="place12__error" role="alert">{error}</p>}
        <div className="place12__list" role="group" aria-label="უბანი">
          {NEIGHBORHOODS.map((n) => (
            <button key={n.name} type="button" aria-pressed={place?.label === n.name}
              onClick={() => { onPlace({ label: n.name, center: n.center, wolt: n.wolt }); onClose(); }}>{n.name}</button>
          ))}
        </div>
        <div className="place12__list" role="group" aria-label="რადიუსი">
          {RADII_KM.map((r) => <button key={r} type="button" aria-pressed={radius === r} onClick={() => onRadius(r)}>{r} კმ</button>)}
        </div>
      </div>
    </Sheet>
  );
}
