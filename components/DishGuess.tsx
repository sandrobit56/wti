"use client";
/**
 * File:        components/DishGuess.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-13
 * Version:     v1.0 — replaces the Supra Flyer arcade (Sandro: "the game should be more interesting").
 * Description: "დღის კერძი" — one dish a day, the same for everyone. The photo starts as a mosaic;
 *   every wrong guess sharpens it and shows, fact by fact, how close the guess was (cuisine,
 *   category, price, heat). Six tries; the spoiler-free grid is shared. Progress and the streak
 *   live in this browser only (localStorage). Rules and data: lib/guess.ts.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { DISHES, priceBand, type Dish } from "@/lib/catalog.ts";
import { typePhoto } from "@/lib/photos.ts";
import {
  EMPTY_STATS, MAX_TRIES, compare, dishFor, msUntilNext, recordResult, restore, riddleNumber, shareGrid, statusOf, tileFor,
  type Clue, type Dir, type Stats,
} from "@/lib/guess.ts";
import { Lines } from "./Lines";
import { Credit } from "./ResultModal";

const SAVE_KEY = "wti:riddle";
const STATS_KEY = "wti:riddle-stats";
const BY_SLUG = new Map(DISHES.map((d) => [d.slug, d]));
const SPICE = ["არ არის", "ცოტა", "ცხარე"] as const;
const ARROW: Record<Dir, string> = { up: "↑", down: "↓", eq: "" };

const read = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) ?? "null") as T | null; } catch { return null; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked: progress just isn't kept */ } };

/**
 * The photo as a mosaic: drawn tiny, then scaled up without smoothing. `tile` is the tile size in
 * percent of the width; 0 draws nothing (the sharp <img> underneath shows through).
 */
function Mosaic({ src, tile }: { src: string; tile: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || !tile) return;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const W = cv.clientWidth, H = cv.clientHeight;
      const cols = Math.max(2, Math.round(100 / tile)), rows = Math.max(2, Math.round(cols * (H / W)));
      const ctx = cv.getContext("2d")!;
      cv.width = W; cv.height = H;
      // cover-crop the photo into the small grid, then blow the grid up with hard edges
      const s = Math.max(cols / img.width, rows / img.height);
      const sw = cols / s, sh = rows / s;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, cols, rows);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(cv, 0, 0, cols, rows, 0, 0, W, H);
    };
    img.src = src;
  }, [src, tile]);
  return tile ? <canvas ref={ref} className="riddle__mosaic" aria-hidden="true" /> : null;
}

function Countdown() {
  const [ms, setMs] = useState(() => msUntilNext(new Date()));
  useEffect(() => { const t = window.setInterval(() => setMs(msUntilNext(new Date())), 1000); return () => window.clearInterval(t); }, []);
  const h = Math.floor(ms / 3_600_000), m = Math.floor((ms % 3_600_000) / 60_000), s = Math.floor((ms % 60_000) / 1000);
  return <span className="riddle__clock">{h}:{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}</span>;
}

function ClueRow({ c }: { c: Clue }) {
  const d = BY_SLUG.get(c.slug)!;
  const cell = (ok: boolean, text: string, arrow = "") => (
    <td className={ok ? "ok" : "no"}><span>{text}</span>{arrow && <b aria-label={arrow === "↑" ? "მეტი" : "ნაკლები"}>{arrow}</b>}</td>
  );
  return (
    <tr className={c.correct ? "riddle__row riddle__row--win" : "riddle__row"}>
      <th scope="row">{d.name}</th>
      {cell(c.cuisine, d.cuisine)}
      {cell(c.category, d.category)}
      {cell(c.price === "eq", "₾".repeat(priceBand(d)), ARROW[c.price])}
      {cell(c.spicy === "eq", SPICE[d.spicy], ARROW[c.spicy])}
    </tr>
  );
}

export function DishGuess({ onDish }: { onDish: (slug: string) => void }) {
  // the riddle depends on the reader's clock and storage. This component only ever renders in the
  // browser (Randomizer is loaded with ssr: false), so both are read once, at first render.
  const [n] = useState(() => riddleNumber(new Date()));
  const [guesses, setGuesses] = useState<string[]>(() => restore(read(SAVE_KEY), n));
  const [stats, setStats] = useState<Stats>(() => ({ ...EMPTY_STATS, ...read<Stats>(STATS_KEY) }));
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const answer: Dish | null = n >= 1 ? dishFor(n) : null;
  const clues = useMemo(() => (answer ? guesses.map((g) => compare(g, answer)) : []), [guesses, answer]);
  const status = statusOf(clues);
  const wrong = clues.filter((c) => !c.correct).length;
  const photo = answer ? typePhoto(answer.slug) : null;

  const options = useMemo(() => {
    const t = q.trim().toLocaleLowerCase("ka");
    if (!t) return [];
    return DISHES.filter((d) => !guesses.includes(d.slug) && d.name.toLocaleLowerCase("ka").includes(t)).slice(0, 6);
  }, [q, guesses]);

  function guess(slug: string) {
    if (!answer || status !== "playing" || guesses.includes(slug)) return;
    const next = [...guesses, slug];
    setGuesses(next);
    write(SAVE_KEY, { n, guesses: next });
    setQ(""); setHi(0);
    const st = statusOf(next.map((g) => compare(g, answer)));
    if (st !== "playing") {
      const s = recordResult(stats, n, st === "won");
      setStats(s); write(STATS_KEY, s);
    } else inputRef.current?.focus();
  }

  async function share() {
    const text = `${shareGrid(n, clues)}\n${location.origin}/#game`;
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text);
      setCopied(true); window.setTimeout(() => setCopied(false), 2000);
    } catch { /* the person closed the share sheet */ }
  }

  const keys = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { setHi((h) => Math.min(h + 1, options.length - 1)); e.preventDefault(); }
    if (e.key === "ArrowUp") { setHi((h) => Math.max(h - 1, 0)); e.preventDefault(); }
    if (e.key === "Enter" && options[hi]) { guess(options[hi].slug); e.preventDefault(); }
    if (e.key === "Escape") setQ("");
  };

  return (
    <section className="game9 sect riddle" id="game" aria-labelledby="game-title">
      <Lines kind="slices" />
      <Lines kind="slices" className="lines9--mirror" />
      <Image className="game9__icarus" src="/collage/icarus-lavash.webp" alt="" aria-hidden="true" width={861} height={651} sizes="344px" />
      <div className="game9__inner">
        <h2 id="game-title" className="title9">დღის კერძი{n >= 1 ? <small> #{n}</small> : null}</h2>
        <p className="lead9">გამოიცანი, რა კერძია ფოტოზე. ყოველი შეცდომა ფოტოს ცოტათი აჩენს. {MAX_TRIES} ცდა, ერთი კერძი დღეში, ყველასთვის ერთი.</p>

        <div className="riddle__board">
          <figure className="riddle__photo">
            {photo && answer ? (
              <>
                {/* plain <img>: Commons files are local, Unsplash must be hotlinked (API guideline) */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.src} alt={status === "playing" ? "დღის კერძის ფოტო, ჯერ გაურკვეველი" : answer.name} className={status === "playing" ? "riddle__img riddle__img--hidden" : "riddle__img"} />
                <Mosaic src={photo.src} tile={tileFor(wrong, status === "won")} />
                {status !== "playing" && <figcaption><Credit p={photo} /></figcaption>}
              </>
            ) : <div className="riddle__img riddle__img--wait" />}
            {status === "playing" && <span className="riddle__tries" aria-live="polite">{MAX_TRIES - guesses.length} ცდა დარჩა</span>}
          </figure>

          <div className="riddle__side">
            {status === "playing" ? (
              <div className="riddle__ask">
                <label htmlFor="riddle-input" className="riddle__label">შენი ვარიანტი</label>
                <input
                  id="riddle-input" ref={inputRef} className="riddle__input" role="combobox" aria-expanded={options.length > 0} value={q} autoComplete="off" disabled={!answer}
                  placeholder="დაწერე კერძის სახელი…" onChange={(e) => { setQ(e.target.value); setHi(0); }} onKeyDown={keys}
                  aria-autocomplete="list" aria-controls="riddle-list" aria-activedescendant={options[hi] ? `riddle-opt-${options[hi].slug}` : undefined}
                />
                {options.length > 0 && (
                  <ul id="riddle-list" className="riddle__list" role="listbox">
                    {options.map((d, i) => (
                      <li key={d.slug} id={`riddle-opt-${d.slug}`} role="option" aria-selected={i === hi}
                        className={i === hi ? "on" : undefined} onMouseDown={(e) => { e.preventDefault(); guess(d.slug); }} onMouseEnter={() => setHi(i)}>
                        {d.name}
                      </li>
                    ))}
                  </ul>
                )}
                {q.trim() && !options.length && <p className="riddle__none">ასეთი კერძი სიაში არ გვაქვს.</p>}
              </div>
            ) : answer && (
              <div className="riddle__end" role="status">
                <p className="riddle__verdict">{status === "won" ? `გამოიცანი ${guesses.length}/${MAX_TRIES}-ში!` : "დღეს ვერ გამოიცანი."}</p>
                <p className="riddle__answer">ეს იყო <b>{answer.name}</b></p>
                <div className="riddle__actions">
                  <button type="button" className="btn9" onClick={share}>{copied ? "დაკოპირდა ✓" : "გაუზიარე შედეგი"}</button>
                  <button type="button" className="btn9 btn9--light" onClick={() => onDish(answer.slug)}>ნახე კერძი</button>
                </div>
                <p className="riddle__next">ახალი კერძი <Countdown /> საათში</p>
                <dl className="riddle__stats">
                  <div><dt>ნათამაშები</dt><dd>{stats.played}</dd></div>
                  <div><dt>მოგება</dt><dd>{stats.played ? Math.round((stats.won / stats.played) * 100) : 0}%</dd></div>
                  <div><dt>სერია</dt><dd>{stats.streak}</dd></div>
                  <div><dt>რეკორდი</dt><dd>{stats.best}</dd></div>
                </dl>
              </div>
            )}

            {clues.length > 0 && (
              <table className="riddle__clues">
                <caption className="sr-only">შენი ვარიანტები და რამდენად ახლოს იყო თითოეული</caption>
                <thead><tr><th scope="col">კერძი</th><th scope="col">სამზარეულო</th><th scope="col">ტიპი</th><th scope="col">ფასი</th><th scope="col">სიცხარე</th></tr></thead>
                <tbody>{clues.map((c) => <ClueRow key={c.slug} c={c} />)}</tbody>
              </table>
            )}
            {status === "playing" && clues.length > 0 && <p className="riddle__key">ფერადი უჯრა ემთხვევა დღის კერძს. ↑ ნიშნავს, რომ დღის კერძი უფრო ძვირი ან უფრო ცხარეა, ↓ ნიშნავს, რომ უფრო იაფი ან ნაკლებად ცხარეა.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
