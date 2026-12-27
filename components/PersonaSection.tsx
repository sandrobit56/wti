"use client";
/**
 * File:        components/PersonaSection.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-27
 * Version:     2026-12-27: speaks English under /en (components/Lang.tsx). v14.3 — a plain pink ground, both its edges get bitten (Bites.tsx). The columns stand behind a low round
 *              hill that carries the name and the button; all clouds are gone.
 *              v14.2 — the parade walks by itself, slowly, and no longer follows the scroll: one screen, an
 *              endless ring, a new persona every few seconds. It waits while you point at it, focus it or it is
 *              off screen, and stops for good once you pick a statue. Names cross-fade; the button is compact.
 *              v14.1 — Figma 412:3: the caption is the name alone (the "NN / 12" counter is gone).
 *              v14.0 — the persona parade: twelve statues on pedestals, the middle one large, its name under it.
 *              v13 — Figma 334:1754: three cards on columns.
 * Description: Section 3, "გაიგე შენი პერსონა". Each statue gets --d, its signed distance from the middle on the
 *              ring; CSS turns that into place, size and opacity and eases between values. With a result the
 *              parade stands still on your persona. Reduced motion: no autoplay.
 */
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { PERSONAS, type Persona } from "@/lib/personas.ts";
import { Bites } from "./Bites";
import { useT } from "./Lang";

type Props = { persona: Persona | null; onStart: () => void };

const ALL = Object.values(PERSONAS);
const N = ALL.length;
const STEP_MS = 4200;

/** Signed distance from the middle on the ring: -N/2 … N/2-1. The wrap happens far outside the visible five. */
const ringOffset = (i: number, mid: number) => ((i - mid + N + N / 2) % N) - N / 2;
const seatOf = (p: Persona | null) => (p ? ALL.findIndex((x) => x.id === p.id) : 0);

export function PersonaSection({ persona, onStart }: Props) {
  const { t } = useT();
  const scene = useRef<HTMLElement>(null);
  const calm = useReducedMotion();
  const [mid, setMid] = useState(() => seatOf(persona));
  const [picked, setPicked] = useState(false);   // you chose a statue: the parade stays there
  const [held, setHeld] = useState(false);       // pointer or focus is on the parade
  const [seen, setSeen] = useState(false);       // the section is on screen
  // a new quiz result moves the parade to your persona
  const [shownFor, setShownFor] = useState(persona?.id);
  if (shownFor !== persona?.id) { setShownFor(persona?.id); setMid(seatOf(persona)); setPicked(false); }

  useEffect(() => {
    const el = scene.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const playing = seen && !held && !picked && !persona && !calm;
  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => setMid((m) => (m + 1) % N), STEP_MS);
    return () => window.clearInterval(t);
  }, [playing]);

  const here = ALL[mid];
  const mine = persona?.id === here.id;

  return (
    <section ref={scene} className={persona ? "parade14 parade14--done sect" : "parade14 sect"} id="persona" aria-labelledby="persona-title">
      <div className="parade14__stage">
        <div className="parade14__air" aria-hidden="true" />
        <h2 id="persona-title" className="parade14__title">{persona ? t(persona.name) : t("გაიგე შენი პერსონა")}</h2>

        <ol className="parade14__row" aria-label={t("12 პერსონა")}
          onPointerEnter={(e) => { if (e.pointerType === "mouse") setHeld(true); }} onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
          {ALL.map((x, i) => {
            const d = ringOffset(i, mid);
            const away = Math.abs(d) > 2;   // off stage: not clickable, not in the tab order
            return (
              <li key={x.id} style={{ ["--d" as string]: d, zIndex: 10 - Math.abs(d) }} className={d === 0 ? "is-mid" : away ? "is-away" : undefined}>
                <button type="button" onClick={() => { setMid(i); setPicked(true); }} aria-label={t(x.name)} aria-current={d === 0 ? "true" : undefined} tabIndex={away ? -1 : 0}>
                  <Image className="parade14__statue" src={`/illustrations/personas-cut/${x.id}.webp`} alt="" width={640} height={1000} sizes="(max-width: 760px) 50vw, 340px" />
                  <Image className="parade14__plinth" src="/collage/column.webp" alt="" aria-hidden="true" width={388} height={411} sizes="(max-width: 760px) 40vw, 240px" />
                </button>
              </li>
            );
          })}
        </ol>
        <span className="floor14" aria-hidden="true" />

        {/* both names share one grid cell, so nothing jumps while they cross */}
        <div className="parade14__caption" aria-live={playing ? "off" : "polite"}>
          <AnimatePresence initial={false}>
            <motion.b key={here.id} initial={{ opacity: 0, y: calm ? 0 : 14 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.6, delay: 0.35 } }}
              exit={{ opacity: 0, y: calm ? 0 : -14, transition: { duration: 0.35 } }}>{mine ? t("შენ") : t(here.name)}</motion.b>
          </AnimatePresence>
        </div>
        <button type="button" className="btn9 parade14__cta" onClick={onStart}>{persona ? t("ხელახლა") : t("გაიარე ტესტი")}</button>
      </div>
      <Bites edge="top" />
      <Bites edge="bottom" />
    </section>
  );
}
