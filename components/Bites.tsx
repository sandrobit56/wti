/**
 * File:        components/Bites.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Jarmelishvili
 * Date:        2026-12-24
 * Version:     v1.0 — the join between two sections is a bitten edge
 * Description: The logo's hero runs along a section's edge as you scroll, eats the dishes lying on it and bites
 *              the edge itself. On the way down (edge="top") the courier drives ahead and drops the dishes;
 *              at the bottom edge the hero runs back the other way.
 *              JS writes one number, --p (0 → 1, how far the edge has travelled up the screen); every position is
 *              CSS calc() on it. --p is 1 without JS and with reduced motion: the edge is simply already bitten.
 *              The bites are circles in the page's ground colour, so both neighbours must end on --p-50.
 */
"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";

const DISHES = {
  top: ["khinkali", "pizza", "khachapuri", "sushi", "burger", "badrijani", "ramen", "mtsvadi", "tacos", "lobiani", "donut", "pkhali"],
  bottom: ["ice-cream", "kubdari", "hot-dog", "tolma", "cake", "shawarma", "salad-bowl", "mchadi", "falafel", "steak", "sandwich", "georgian-sweets"],
} as const;

export function Bites({ edge }: { edge: "top" | "bottom" }) {
  const line = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = line.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = el.getBoundingClientRect().top / window.innerHeight;   // 1 = the bottom of the screen
      el.style.setProperty("--p", Math.min(1, Math.max(0, (0.95 - y) / 0.75)).toFixed(4));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(frame); };
  }, []);

  return (
    <div ref={line} className={`bites14 bites14--${edge}`} aria-hidden="true">
      {DISHES[edge].map((slug, i) => (
        <span key={slug} className="bites14__seat" style={{ "--i": i } as React.CSSProperties}>
          <i />
          <Image src={`/stickers/${slug}.webp`} alt="" width={256} height={256} sizes="72px" />
        </span>
      ))}
      {edge === "top" && <Image className="bites14__courier" src="/collage/courier-scooter.webp" alt="" width={458} height={456} sizes="120px" />}
      {/* the logo's hero, in two jaws so it can chew */}
      <svg className="bites14__hero" viewBox="-100 -140 200 240">
        <g className="bites14__jaw bites14__jaw--low"><path d="M-86 0A86 86 0 0 0 86 0Z" fill="#F2A91E" /></g>
        <g className="bites14__jaw bites14__jaw--top">
          <path d="M-86 1A86 86 0 0 1 86 1Z" fill="#FFC93C" />
          <path d="M-39-68V-97L-19-82 0-114 20-82 39-97V-68Z" fill="#F1435E" stroke="#F1435E" strokeWidth="6" strokeLinejoin="round" />
          <circle cx="12" cy="-42" r="12" fill="#163C3A" /><circle cx="16" cy="-46" r="3.6" fill="#fff" />
        </g>
      </svg>
    </div>
  );
}
