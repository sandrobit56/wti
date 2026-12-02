"use client";
/**
 * File:        components/PersonaSection.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-02
 * Version:     v4.0 — after the test: no text column. The card that came out sits in the centre,
 *              its name as the title; tapping the card flips it to the details (what it means +
 *              which dishes the wheel now favours). Below: "ტესტი თავიდან" and "12 პერსონა".
 *              Before the test: unchanged (eyebrow → title → lead → buttons, card on the right).
 * Description: The persona section of the home page.
 */
import { DISHES } from "@/lib/catalog.ts";
import type { Persona } from "@/lib/personas.ts";
import Image from "next/image";
import { useState } from "react";
import { Lines } from "./Lines";

type Props = { persona: Persona | null; onStart: () => void; onGallery: () => void };

function Clouds() {
  return <div className="persona9__clouds" aria-hidden="true"><Image src="/collage/clouds-soft.webp" alt="" width={1600} height={406} sizes="969px" /></div>;
}

/** Result view: one centred, flippable card. */
function PersonaResult({ persona, onStart, onGallery }: { persona: Persona; onStart: () => void; onGallery: () => void }) {
  const [flipped, setFlipped] = useState(false);
  const favours = DISHES.filter(persona.matches).slice(0, 4).map((d) => d.name);
  return (
    <div className="persona9__result">
      <h2 id="persona-title" className="title9 persona9__name">{persona.name}</h2>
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
      <p className="persona9__flip" aria-hidden="true">{flipped ? "დააჭირე და დააბრუნე" : "დააჭირე ბარათს — გადააბრუნე"}</p>
      <div className="persona9__btns">
        <button className="btn9" onClick={onStart}>ტესტი თავიდან</button>
        <button className="btn9 btn9--light" onClick={onGallery}>12 პერსონა</button>
      </div>
    </div>
  );
}

export function PersonaSection({ persona, onStart, onGallery }: Props) {
  return (
    <section className={persona ? "persona9 persona9--done sect" : "persona9 sect"} id="persona" aria-labelledby="persona-title">
      <Lines kind="card" />
      <Clouds />
      {persona ? <PersonaResult key={persona.id} persona={persona} onStart={onStart} onGallery={onGallery} /> : (
        <div className="persona9__card">
          <div className="persona9__text">
            <p className="persona9__eyebrow">ტესტი · 1 წუთი</p>
            <h2 id="persona-title" className="title9">გაიგე შენი პერსონა</h2>
            <p className="lead9 lead9--left">7 კითხვა, ერთი წუთი და ბორბალი შენს კუჭზე მოირგება.</p>
            <div className="persona9__btns">
              <button className="btn9" onClick={onStart}>გაიარე ტესტი</button>
              <button className="btn9 btn9--light" onClick={onGallery}>12 პერსონა</button>
            </div>
          </div>
          <button type="button" className="persona9__tarot" onClick={onStart} aria-label="ტესტის დაწყება">
            <Image className="persona9__art" src="/illustrations/personas/tamada.webp" alt="" width={450} height={600} sizes="300px" />
          </button>
        </div>
      )}
    </section>
  );
}
