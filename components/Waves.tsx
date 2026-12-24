/**
 * File:        components/Waves.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-24
 * Version:     v1.0 — the moving rings behind the critic's notebook.
 * Description: Sound waves: soft rings that leave the critic's notebook and
 *              fade as they grow. CSS only: each ring animates scale and opacity, so it stays on the
 *              compositor. The parent decides the centre; reduced motion shows the rings standing still.
 *              Styles: app/v14.css (.waves14).
 */
const RINGS = [0, 1, 2, 3, 4, 5];

export function Waves({ className = "" }: { className?: string }) {
  return (
    <span className={`waves14 ${className}`} aria-hidden="true">
      {RINGS.map((i) => <i key={i} style={{ ["--i" as string]: i, ["--n" as string]: RINGS.length }} />)}
    </span>
  );
}
