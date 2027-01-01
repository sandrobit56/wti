/**
 * File:        components/CriticNotebook.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Jarmelishvili
 * Date:        2026-12-27
 * Version:     2026-12-27: speaks English under /en (components/Lang.tsx). v14.1 (2026-12-24): "გახსენი" is a button under the book; the book opens on real paper and can be
 *              read first, then the pieces slide out from behind it (never over the text) and float; steps
 *              without numbers; waves behind both states; opening scrolls through lib/scroller.
 *              v14 (2026-12-19): the closed notebook leans towards the cursor; scroll hook shared. v13 polish (2026-12-19): steps are titles only; the scroll cue is an arrow, not a sentence. v1.0 — v12 critics, object + motion (technique reference: kyoosangchoi.com — an object you
 *              open, then a slow-scroll scene that scatters things out of it; only the technique, our style)
 * Description: The critic's notebook. Closed: a scattered-type question and a coral collage notebook
 *   that says "გახსენი". Opened: the cover swings open and the section becomes a scroll scene — our
 *   collage pieces fly out of the notebook, the three steps arrive one by one, and the last frame is
 *   the one button that opens the sign-up form.
 *
 *   How the motion works (so it stays cheap): JS only writes one number, --p (0→1, how far the reader
 *   has scrolled through the scene), on the sticky stage. Every object's position, size and opacity is
 *   CSS calc() on --p, so the browser animates transforms on the compositor — no per-frame React work.
 *   prefers-reduced-motion: no scene; opening shows the steps and the button straight away.
 */
"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { scrollToEl } from "@/lib/scroller.ts";
import { useScrollProgress } from "./useScrollProgress";
import { Waves } from "./Waves";
import { useT } from "./Lang";

type Props = { onJoin: () => void; done: boolean };

/** Pieces that fly out: final offset from the centre (vw / vh), turn, size and start (0–1 of the scroll). */
const PIECES = [
  { src: "/collage/khinkali-hand.webp", w: 605, h: 1000, x: -34, y: -22, r: -14, size: 15, d: 0.00 },
  { src: "/collage/discobolus-sushi.webp", w: 459, h: 671, x: 33, y: -16, r: 8, size: 15, d: 0.03 },
  { src: "/collage/chili.webp", w: 438, h: 423, x: -40, y: 24, r: 22, size: 9, d: 0.06 },
  { src: "/collage/pomegranate.webp", w: 384, h: 425, x: 38, y: 27, r: -12, size: 9, d: 0.09 },
  { src: "/collage/churchkhela.webp", w: 83, h: 600, x: -16, y: -36, r: 30, size: 3.5, d: 0.05 },
  { src: "/collage/tarragon.webp", w: 529, h: 482, x: 18, y: 36, r: -26, size: 9, d: 0.11 },
  { src: "/stickers/khachapuri.webp", w: 256, h: 256, x: -22, y: 34, r: 10, size: 7, d: 0.08 },
  { src: "/stickers/sushi.webp", w: 256, h: 256, x: 22, y: -36, r: -8, size: 6, d: 0.12 },
  { src: "/collage/dionysus.webp", w: 633, h: 1000, x: -45, y: -2, r: 4, size: 11, d: 0.14, wide: true },
  { src: "/collage/athena.webp", w: 645, h: 1000, x: 45, y: 4, r: -5, size: 11, d: 0.16, wide: true },
] as const;

const STEPS = [
  "შემოგვიერთდი", "გასინჯე", "დაწერე პირდაპირ",
] as const;

/** Writes scroll progress through `el` (0 at its top, 1 when its end reaches the viewport bottom) into --p. */
export function CriticNotebook({ onJoin, done }: Props) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const scene = useRef<HTMLDivElement>(null);
  useScrollProgress(scene, open);

  function openBook() {
    setOpen(true);
    // start the scene from its first frame: the section top meets the viewport top
    // the button is gone after this, so focus moves to the scene (keyboard and screen-reader users keep their place)
    requestAnimationFrame(() => {
      const el = scene.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      scrollToEl(el, { instant: window.matchMedia("(prefers-reduced-motion: reduce)").matches });
    });
  }

  return (
    <div className={open ? "nb12 is-open" : "nb12"}>
      {!open && (
        <div className="nb12__closed">
          <Waves />
          <div className="nb12__lift">
          <button type="button" className="nb12__book" onClick={openBook} aria-expanded={false} aria-controls="nb12-scene"
            onPointerMove={(e) => {
              // the closed notebook leans towards the cursor (mouse only): a small, physical invitation to open it
              if (e.pointerType !== "mouse") return;
              const b = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.setProperty("--tx", String(((e.clientX - b.left) / b.width - 0.5).toFixed(3)));
              e.currentTarget.style.setProperty("--ty", String(((e.clientY - b.top) / b.height - 0.5).toFixed(3)));
            }}
            onPointerLeave={(e) => { e.currentTarget.style.setProperty("--tx", "0"); e.currentTarget.style.setProperty("--ty", "0"); }}
            aria-label={t("გახსენი კრიტიკოსის ბლოკნოტი")}>
            <span className="nb12__cover">
              <span className="nb12__band" aria-hidden="true" />
              <span className="nb12__label">{t("კრიტიკოსის")}<br />{t("ბლოკნოტი")}</span>
              <Image className="nb12__stk nb12__stk--a" src="/stickers/khinkali.webp" alt="" width={256} height={256} sizes="96px" />
              <Image className="nb12__stk nb12__stk--b" src="/stickers/pizza.webp" alt="" width={256} height={256} sizes="72px" />
              <Image className="nb12__stk nb12__stk--c" src="/collage/chili.webp" alt="" width={438} height={423} sizes="80px" />
              <span className="nb12__stamp" aria-hidden="true">{t("თბილისი")}</span>
            </span>
          </button>
          {/* the book itself is the same button for pointer and keyboard; this is its visible label */}
          <button type="button" className="btn9 nb14__open" onClick={openBook} tabIndex={-1} aria-hidden="true">{t("გახსენი")}</button>
          </div>
        </div>
      )}

      {open && (
        <div className="nb12__scene" id="nb12-scene" ref={scene} tabIndex={-1} role="region" aria-label={t("კრიტიკოსის ბლოკნოტი — სამი ნაბიჯი")}>
          <div className="nb12__stage">
            <Waves />
            <span className="nb12__glow" aria-hidden="true" />
            <div className="nb12__opened" aria-hidden="true">
              <span className="nb12__page">
                <span className="nb12__note"><b>{t("ვიზიტი №1")}</b><i>{t("რა ვნახე")}</i><i>{t("რა გავსინჯე")}</i><i>{t("რას ვწერ")}</i><em>★ ★ ★ ☆ ☆</em></span>
              </span>
              <span className="nb12__lid" />
            </div>
            {PIECES.map((p) => (
              <Image key={p.src} className={"wide" in p ? "nb12__piece nb12__piece--wide" : "nb12__piece"} src={p.src} alt="" aria-hidden="true"
                width={p.w} height={p.h} sizes={`${Math.round(p.size * 14)}px`}
                style={{ "--x": p.x, "--y": p.y, "--r": p.r, "--s": p.size, "--d": p.d + 0.16 } as React.CSSProperties} />
            ))}
            <ol className="nb12__steps">
              {STEPS.map((s, i) => (
                <li key={s} style={{ "--t": 0.5 + i * 0.1 } as React.CSSProperties}>
                  <b>{t(s)}</b>
                </li>
              ))}
            </ol>
            <div className="nb12__end">
              {done
                ? <p className="join__done" role="status">{t("მადლობა! როცა პირველ შეფასებას დავგეგმავთ, მოგწერთ.")}</p>
                : <button type="button" className="btn9 nb12__cta" onClick={onJoin}>{t("გახდი კრიტიკოსი")}</button>}
            </div>
            <span className="nb12__hint" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28"><path d="M12 4v14m-6-6 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
          </div>
        </div>
      )}
    </div>
  );
}
