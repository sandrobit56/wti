"use client";
/**
 * File:        components/PersonaSection.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-09
 * Version:     v5.0 — Sandro's frame 277:2: one stage for both states — a cloud sky (Figma "Clouds"
 *              shader, 20%), the card centred on a marble column, the two buttons on the column's capital.
 *              The name stays the section heading for screen readers; visually the card speaks.
 *              v4.0 — after the test: no text column. The card that came out sits in the centre,
 *              its name as the title; tapping the card flips it to the details (what it means +
 *              which dishes the wheel now favours). Below: "ტესტი თავიდან" and "12 პერსონა".
 *              Before the test: unchanged (eyebrow → title → lead → buttons, card on the right).
 * Description: The persona section of the home page.
 */
import { DISHES } from "@/lib/catalog.ts";
import type { Persona } from "@/lib/personas.ts";
import Image from "next/image";
import { useState } from "react";
import { FigmaFill9 } from "./FigmaShaders";

type Props = { persona: Persona | null; onStart: () => void; onGallery: () => void };

/** Figma 277:6: shader sky behind everything, marble column rising from the section's bottom edge. */
function Stage() {
  return (
    <>
      <FigmaFill9 name="personaSky" className="persona9__sky" />
      <Image className="persona9__column" src="/collage/column.webp" alt="" aria-hidden="true" width={388} height={411} sizes="388px" />
    </>
  );
}

/** Result view: one centred, flippable card. */
function PersonaResult({ persona, onStart, onGallery }: { persona: Persona; onStart: () => void; onGallery: () => void }) {
  const [flipped, setFlipped] = useState(false);
  const favours = DISHES.filter(persona.matches).slice(0, 4).map((d) => d.name);
  return (
    <div className="persona9__result">
      <h2 id="persona-title" className="sr-only">{persona.name}</h2>
      <button type="button" className={flipped ? "pcard9 is-flipped" : "pcard9"} onClick={() => setFlipped((f) => !f)}
        aria-pressed={flipped} aria-label={flipped ? "ბარათის წინა მხარე" : "გადააბრუნე ბარათი — დეტალები"}>
        <span className="pcard9__inner">
          <span className="pcard9__face pcard9__front">
            <Image className="persona9__art" src={`/illustrations/personas/${persona.id}.webp`} alt="" width={450} height={600} sizes="300px" />
          </span>
          <span className="pcard9__face pcard9__back" aria-hidden={!flipped}>
            <b>{persona.name}</b>
            <span className="pcard9__line">{persona.line}</span>
            {favours.length > 0 && (
              <span className="pcard9__fav"><small>ბორბალი ახლა უფრო ხშირად გთავაზობს</small>{favours.join(" · ")}</span>
            )}
          </span>
        </span>
      </button>
            <div className="persona9__btns">
        <button className="btn9" onClick={onStart}>ტესტი თავიდან</button>
        <button className="btn9 btn9--light" onClick={onGallery}>12 პერსონა</button>
      </div>
    </div>
  );
}

export function PersonaSection({ persona, onStart, onGallery }: Props) {
  return (
    <section className={persona ? "persona9 persona9--stage persona9--done sect" : "persona9 persona9--stage sect"} id="persona" aria-labelledby="persona-title">
      <Stage />
      {persona ? <PersonaResult key={persona.id} persona={persona} onStart={onStart} onGallery={onGallery} /> : (
        <div className="persona9__result">
          <p className="persona9__eyebrow">ტესტი · 1 წუთი</p>
          <h2 id="persona-title" className="title9 persona9__intro">გაიგე შენი პერსონა</h2>
          <button type="button" className="pcard9" onClick={onStart} aria-label="ტესტის დაწყება">
            <span className="pcard9__inner">
              <span className="pcard9__face pcard9__front">
                <Image className="persona9__art" src="/illustrations/personas/tamada.webp" alt="" width={450} height={600} sizes="300px" />
              </span>
            </span>
          </button>
          <div className="persona9__btns">
            <button className="btn9" onClick={onStart}>გაიარე ტესტი</button>
            <button className="btn9 btn9--light" onClick={onGallery}>12 პერსონა</button>
          </div>
        </div>
      )}
    </section>
  );
}
