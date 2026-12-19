/**
 * File:        components/Badge12.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-20
 * Version:     v1.2 — a button badge can be disabled (the hero's plate hub when too few dishes fit).
 *              v1.1 — v12 details: still (Figma does not turn), words fill the ring only when `around`
 *              (hero badge); the critics badges run one phrase over the top like in Figma. v1.0
 * Description: The coral round badge Sandro uses as the "next step" link in every section: a #ff3d5e
 *   disc with a soft white ring (Figma's "Concentric patterns" shader, 20%), white words running round
 *   the edge, and an arrow in the middle. A link (href) or a button (onClick) — never both, so each
 *   badge has exactly one job. Without WebGPU the ring simply isn't drawn; the disc stays.
 */
"use client";
import { useId } from "react";
import { FigmaFill9 } from "./FigmaShaders";

/** the words run once round the whole circle (r = 47 in a 120 box), less a hair so the ends don't touch */
const RING = Math.round(2 * Math.PI * 47) - 4;

type Common = { words: string; arrow: "down" | "right"; label: string; className?: string; around?: boolean };
type Props = Common & ({ href: string; onClick?: never; disabled?: never } | { onClick: () => void; href?: never; disabled?: boolean });

export function Badge12({ words, arrow, label, className, href, onClick, disabled, around = false }: Props) {
  const id = useId().replace(/:/g, "");
  const inner = (
    <>
      <FigmaFill9 name="badgeRing" className="badge12__ring" />
      <svg className="badge12__words" viewBox="0 0 120 120" aria-hidden="true">
        <defs><path id={`b12-${id}`} d="M60 60 m-47 0 a47 47 0 1 1 94 0 a47 47 0 1 1 -94 0" /></defs>
        <text><textPath href={`#b12-${id}`} {...(around ? { textLength: RING, lengthAdjust: "spacing" as const } : {})}>{words}</textPath></text>
      </svg>
      <span className={`badge12__arrow badge12__arrow--${arrow}`} aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24"><path d="M12 4v16m0 0-6-6m6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
    </>
  );
  const cls = `badge12${around ? "" : " badge12--phrase"}${className ? ` ${className}` : ""}`;
  return href
    ? <a href={href} className={cls} aria-label={label}>{inner}</a>
    : <button type="button" className={cls} onClick={onClick} disabled={disabled} aria-label={label}>{inner}</button>;
}
