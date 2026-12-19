/**
 * File:        components/useScrollProgress.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-19
 * Version:     v1.0 — moved out of CriticNotebook so the persona parade can share it
 * Description: Writes --p (0 → 1) on a tall element while it scrolls past: 0 when its top meets the
 *              viewport top, 1 when its bottom meets the viewport bottom. One rAF per frame at most;
 *              CSS reads --p, so React never re-renders on scroll. Returns nothing; `onProgress`
 *              is for the few things CSS can't do (e.g. which item is in the middle).
 */
import { useEffect } from "react";

export function useScrollProgress(el: React.RefObject<HTMLElement | null>, on: boolean, onProgress?: (p: number) => void) {
  useEffect(() => {
    const node = el.current;
    if (!on || !node) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = node.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 1;
      node.style.setProperty("--p", p.toFixed(4));
      onProgress?.(p);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(frame); };
  }, [el, on, onProgress]);
}
