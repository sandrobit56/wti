/**
 * File:        lib/scroller.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-21
 * Version:     v1.0 — one way to scroll the page to an element in code.
 * Description: When smooth scroll (Lenis, set up by components/Motion14.tsx) is running, page scrolls in
 *   code must go through it, or the browser's own smooth scroll and Lenis fight over the position.
 *   Motion14 registers its instance here; everyone else calls scrollToEl() and never touches Lenis.
 *   Without Lenis (reduced motion, or before it loads) it is plain scrollIntoView.
 */

type Smooth = { scrollTo: (target: HTMLElement, opts?: { offset?: number; duration?: number; immediate?: boolean; onComplete?: () => void }) => void };

let smooth: Smooth | null = null;

/** Motion14 calls this with its Lenis instance, and with null when it tears down. */
export function setSmoothScroller(s: Smooth | null) { smooth = s; }

/** Scroll the page so `el` starts at the top. `onDone` runs once the page has stopped. */
export function scrollToEl(el: HTMLElement, opts: { instant?: boolean; onDone?: () => void } = {}) {
  if (smooth) { smooth.scrollTo(el, { duration: 1.1, immediate: opts.instant, onComplete: opts.onDone }); return; }
  el.scrollIntoView({ behavior: opts.instant ? "auto" : "smooth", block: "start" });
  if (!opts.onDone) return;
  if (opts.instant) { opts.onDone(); return; }
  let fired = false;
  const done = () => { if (!fired) { fired = true; opts.onDone!(); } };
  window.addEventListener("scrollend", done, { once: true });
  window.setTimeout(done, 1100);   // browsers without scrollend
}
