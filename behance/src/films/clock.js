/**
 * File:        behance/src/films/clock.js
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Jarmelishvili
 * Date:        2026-12-30
 * Version:     v1.0
 * Description: A hand-cranked clock, put into every frame before its own scripts run (behance/film.mjs).
 *              Timers, requestAnimationFrame, Date, CSS animations and SMIL only move when __clock.step(ms) is
 *              called, so the camera can take as long as it likes over each picture and the film is still smooth.
 */
(() => {
  if (window.__clock) return;
  const RealDate = Date, realRaf = requestAnimationFrame.bind(window), realTimeout = setTimeout.bind(window);
  const START = new RealDate(2026, 11, 30, 13, 30).getTime();
  let now = 0, id = 1, seed = 7;
  const timers = new Map(), seen = new WeakMap();
  let frames = new Map();

  performance.now = () => now;
  window.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(START + now); } static now() { return START + now; } };
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++id, { at: now + Math.max(0, +ms || 0), fn, a }); return id; };
  window.setInterval = (fn, ms = 0, ...a) => { const every = Math.max(4, +ms || 0); timers.set(++id, { at: now + every, fn, a, every }); return id; };
  window.clearTimeout = window.clearInterval = (n) => { timers.delete(n); };
  window.requestAnimationFrame = (fn) => { frames.set(++id, fn); return id; };
  window.cancelAnimationFrame = (n) => { frames.delete(n); };
  window.requestIdleCallback = (fn) => window.setTimeout(() => fn({ didTimeout: false, timeRemaining: () => 20 }), 1);
  window.cancelIdleCallback = window.clearTimeout;
  Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  const run = (fn, ...a) => { try { if (typeof fn === "function") fn(...a); } catch (e) { console.error(e); } };
  window.__clock = {
    seed: (n) => { seed = n; },
    now: () => now,
    painted: () => new Promise((r) => realRaf(() => realRaf(r))),
    rest: (ms) => new Promise((r) => realTimeout(r, ms)),
    /** New CSS animations wait at their first picture until the next step. */
    hold() { for (const a of document.getAnimations?.() ?? []) if (a.timeline === document.timeline && !seen.has(a)) { seen.set(a, 0); a.pause(); a.currentTime = 0; } },
    step(ms) {
      this.hold();
      now += ms;
      // as in a browser: animations move first, then timers and frames, which may start new ones
      for (const a of document.getAnimations?.() ?? []) {
        if (!seen.has(a) || a.timeline !== document.timeline) continue;      // scroll-driven ones follow the scroll, not the clock
        const t = seen.get(a) + ms * a.playbackRate;
        seen.set(a, t);
        const end = a.effect?.getComputedTiming().endTime ?? Infinity;
        if (t >= end) { try { a.finish(); } catch { a.cancel(); } } else { a.pause(); a.currentTime = t; }
      }
      for (const [n, t] of [...timers].sort((a, b) => a[1].at - b[1].at)) {
        if (t.at > now || !timers.has(n)) continue;
        if (t.every) t.at += t.every; else timers.delete(n);
        run(t.fn, ...t.a);
      }
      const due = frames; frames = new Map();
      for (const fn of due.values()) run(fn, now);
      for (const s of document.querySelectorAll("svg")) if (s.querySelector("animate,animateTransform,animateMotion")) { s.pauseAnimations(); s.setCurrentTime(now / 1000); }
    },
  };
})();
