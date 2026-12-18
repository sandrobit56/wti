"use client";
/**
 * File:        components/PersonaSection.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-18
 * Version:     copy without the wheel (2026-12-18). v6.0 — v12 (Figma 334:1739): a plain header band (title, one line, coral badge to the critics)
 *              over a cloud stage (Figma "Clouds", new params) with three marble columns; your card stands on
 *              the middle one, two other personas on the sides (decoration). v5.0 — Sandro's frame 277:2: one stage for both states — a cloud sky (Figma "Clouds"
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
import { Badge12 } from "./Badge12";

type Props = { persona: Persona | null; onStart: () => void; onGallery: () => void };

/** The two side cards are decoration: other personas, never the one in the middle. */
const SIDES = ["khinkali", "sushi", "grandma"];
const sides = (mid: string) => SIDES.filter((id) => id !== mid).slice(0, 2);

/** Middle card: before the quiz it starts it; after, it flips to show what the persona means. */
function MiddleCard({ persona, onStart }: { persona: Persona | null; onStart: () => void }) {
  const [flipped, setFlipped] = useState(false);
  if (!persona) {
    return (
      <button type="button" className="pcard9 persona12__card" onClick={onStart} aria-label="ტესტის დაწყება">
        <span className="pcard9__inner"><span className="pcard9__face pcard9__front">
          <Image className="persona9__art" src="/illustrations/personas/tamada.webp" alt="" width={450} height={600} sizes="266px" />
        </span></span>
      </button>
    );
  }
  const favours = DISHES.filter(persona.matches).slice(0, 4).map((d) => d.name);
  return (
    <button type="button" className={flipped ? "pcard9 persona12__card is-flipped" : "pcard9 persona12__card"} onClick={() => setFlipped((f) => !f)}
      aria-pressed={flipped} aria-label={flipped ? "ბარათის წინა მხარე" : "გადააბრუნე ბარათი — დეტალები"}>
      <span className="pcard9__inner">
        <span className="pcard9__face pcard9__front">
          <Image className="persona9__art" src={`/illustrations/personas/${persona.id}.webp`} alt="" width={450} height={600} sizes="266px" />
        </span>
        <span className="pcard9__face pcard9__back" aria-hidden={!flipped}>
          <b>{persona.name}</b>
          <span className="pcard9__line">{persona.line}</span>
          {favours.length > 0 && <span className="pcard9__fav"><small>ახლა უფრო ხშირად გთავაზობთ</small>{favours.join(" · ")}</span>}
        </span>
      </span>
    </button>
  );
}

export function PersonaSection({ persona, onStart, onGallery }: Props) {
  const [left, right] = sides(persona?.id ?? "tamada");
  return (
    <section className={persona ? "persona12 persona12--done sect" : "persona12 sect"} id="persona" aria-labelledby="persona-title">
      <div className="persona12__head">
        <div>
          <h2 id="persona-title" className="persona12__title">{persona ? persona.name : "გაიგე შენი პერსონა"}</h2>
          <p className="persona12__lead">{persona ? persona.line : "12 პერსონა, რომელიც გამოხატავს შენს გემოვნებას და ხასიათს"}</p>
        </div>
        <Badge12 className="persona12__badge" href="#join" words="გახდი კრიტიკოსი" arrow="down" label="გახდი კრიტიკოსი" />
      </div>
      <div className="persona12__stage">
        <FigmaFill9 name="personaSky12" className="persona12__sky" />
        <div className="persona12__col persona12__col--l" aria-hidden="true">
          <Image className="persona12__side" src={`/illustrations/personas/${left}.webp`} alt="" width={450} height={600} sizes="178px" />
          <Image className="persona12__marble" src="/collage/column.webp" alt="" width={388} height={411} sizes="254px" />
        </div>
        <div className="persona12__col persona12__col--m">
          <MiddleCard key={persona?.id ?? "none"} persona={persona} onStart={onStart} />
          <div className="persona9__btns persona12__btns">
            <button className="btn9" onClick={onStart}>{persona ? "ტესტი თავიდან" : "გაიარე ტესტი"}</button>
            <button className="btn9 btn9--light" onClick={onGallery}>12 პერსონა</button>
          </div>
          <Image className="persona12__marble" src="/collage/column.webp" alt="" aria-hidden="true" width={388} height={411} sizes="293px" />
        </div>
        <div className="persona12__col persona12__col--r" aria-hidden="true">
          <Image className="persona12__side" src={`/illustrations/personas/${right}.webp`} alt="" width={450} height={600} sizes="203px" />
          <Image className="persona12__marble" src="/collage/column.webp" alt="" width={388} height={411} sizes="213px" />
        </div>
      </div>
    </section>
  );
}
