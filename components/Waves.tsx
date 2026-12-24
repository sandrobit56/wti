/**
 * File:        components/Waves.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-24
 * Version:     v1.1 — the rings stand still: the notebook is the only thing that moves there.
 *              v1.0 — the moving rings behind the critic's notebook.
 * Description: Soft, still rings around the critic's notebook. CSS only; the parent decides the centre.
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
