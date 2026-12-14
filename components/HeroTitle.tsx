/**
 * File:        components/HeroTitle.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-15
 * Version:     v2.2 — v12: the big title is gone from the design; the h1 stays for screen readers and
 *              search (visually hidden), the subline is dropped. After a spin: dish name + "სად შეჭამ?". v2.1 — v11 editorial: one-line subline under the wordmark; v8 — Figma frame 191:615: one plain line in BPG SF DG, coral, no strips;
 *              the winner is a quiet line under it with a link down to "სად შეჭამ?".
 *              (v7 paper strips, v6 ransom letters, v5 three.js sign …)
 * Description: The hero's headline. Rendered by the loading shell (no winner) and the live
 *              hero, so the layout never jumps. The winner line is a live region, so screen
 *              readers hear the result.
 */
type Props = { winner?: string | null; onOpen?: () => void };

export function HeroTitle({ winner = null, onOpen }: Props) {
  return (
    <div className="hero9__head">
      <h1 className="sr-only">რა ვჭამოთ დღეს?</h1>
      <p className="hero9__winner" aria-live="polite">
        {winner && (
          <>
            <b>{winner}!</b>
            {onOpen && <button className="btn9 btn9--light hero9__go" onClick={onOpen}>სად შეჭამ?</button>}
          </>
        )}
      </p>
    </div>
  );
}
