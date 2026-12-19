"use client";
/**
 * File:        components/PersonaSection.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-19
 * Version:     v14.0 — the persona parade. The twelve statues (cut out of their coloured cards, so they
 *              stand on our pink) pass by on pedestals while you scroll; the one in the middle grows and
 *              its name sits under it. Your own persona, once you have one, is where the parade stops.
 *              One button: the quiz. The gallery popup and the side badge are gone: the parade is the gallery.
 *              v13 — Figma 334:1754: three cards on columns.
 * Description: Section 3, "გაიგე შენი პერსონა". A tall section with a sticky stage; scroll progress (--p) moves
 *              the row, so the motion is the reader's own scrolling (nothing plays by itself).
 */
import Image from "next/image";
import { useCallback, useMemo, useRef, useState } from "react";
import { PERSONAS, type Persona } from "@/lib/personas.ts";
import { FigmaFill9 } from "./FigmaShaders";
import { useScrollProgress } from "./useScrollProgress";

type Props = { persona: Persona | null; onStart: () => void };

const ALL = Object.values(PERSONAS);

export function PersonaSection({ persona, onStart }: Props) {
  const scene = useRef<HTMLElement>(null);
  // with a result, the parade is ordered so yours is the last stop
  const order = useMemo(() => (persona ? [...ALL.filter((x) => x.id !== persona.id), persona] : ALL), [persona]);
  const [mid, setMid] = useState(0);
  const onProgress = useCallback((p: number) => setMid(Math.round(p * (order.length - 1))), [order.length]);
  useScrollProgress(scene, true, onProgress);
  const here = order[mid];

  /** A side statue is a way to get there: scroll until it is the middle one. */
  function goTo(i: number) {
    const el = scene.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + (span * i) / (order.length - 1), behavior: "smooth" });
  }

  return (
    <section ref={scene} className={persona ? "parade14 parade14--done sect" : "parade14 sect"} id="persona" aria-labelledby="persona-title"
      style={{ ["--n" as string]: order.length }}>
      <div className="parade14__stage">
        <FigmaFill9 name="personaSky12" className="parade14__sky" />
        <h2 id="persona-title" className="parade14__title">{persona ? persona.name : "გაიგე შენი პერსონა"}</h2>

        <ol className="parade14__row" aria-label="12 პერსონა">
          {order.map((x, i) => (
            <li key={x.id} style={{ ["--i" as string]: i }} className={i === mid ? "is-mid" : undefined}>
              <button type="button" onClick={() => goTo(i)} aria-label={x.name} aria-current={i === mid ? "true" : undefined} tabIndex={i === mid ? 0 : -1}>
                <Image className="parade14__statue" src={`/illustrations/personas-cut/${x.id}.webp`} alt="" width={640} height={1000} sizes="(max-width: 760px) 50vw, 340px" />
                <Image className="parade14__plinth" src="/collage/column.webp" alt="" aria-hidden="true" width={388} height={411} sizes="(max-width: 760px) 40vw, 240px" />
              </button>
            </li>
          ))}
        </ol>

        <div className="parade14__caption" aria-live="polite">
          <span className="parade14__index">{String(mid + 1).padStart(2, "0")} / {order.length}</span>
          <b key={here.id}>{persona && here.id === persona.id ? "შენ" : here.name}</b>
        </div>
        <button type="button" className="btn9 parade14__cta" onClick={onStart}>{persona ? "ხელახლა" : "გაიარე ტესტი"}</button>
      </div>
    </section>
  );
}

