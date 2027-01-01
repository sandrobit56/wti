/**
 * File:        behance/src/films/film.js
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Jarmelishvili
 * Date:        2026-12-30
 * Version:     v1.0
 * Description: What every film page shares: the real site in a frame, a finger that taps it, the logo's hero, and
 *              the crank behance/film.mjs turns. A film calls film({ seconds, boot, cues, draw }):
 *                boot()  runs before the first picture, with the clock running
 *                cues    [[second, fn]…] run once each
 *                draw(t) runs on every picture
 */
export const $ = (s, root = document) => root.querySelector(s);
export const site = () => $("iframe")?.contentWindow;
export const inSite = (s) => site().document.querySelector(s);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const part = (t, from, to) => clamp((t - from) / (to - from));
export const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
export const out = (x) => 1 - (1 - x) ** 4;

export const HERO = `<svg class="pac" viewBox="-100 -140 200 240"><g class="low"><path d="M-86 0A86 86 0 0 0 86 0Z" fill="#F2A91E"/></g><g class="top"><path d="M-86 1A86 86 0 0 1 86 1Z" fill="#FFC93C"/><path d="M-39-68V-97L-19-82 0-114 20-82 39-97V-68Z" fill="#F1435E" stroke="#F1435E" stroke-width="6" stroke-linejoin="round"/><circle cx="12" cy="-42" r="12" fill="#163C3A"/><circle cx="16" cy="-46" r="3.6" fill="#fff"/></g></svg>`;
/** 0 = mouth shut, 1 = wide open */
export function chew(svg, open) { $(".low", svg).setAttribute("transform", `rotate(${30 * open})`); $(".top", svg).setAttribute("transform", `rotate(${-28 * open})`); }

export const wait = async (ms) => { for (let i = 0; i < ms / 16; i++) await crank(16); };

const windows = () => [window, ...[...document.querySelectorAll("iframe")].map((f) => f.contentWindow)].filter((w) => w.__clock);
/** The clock moves in small bites, so nothing that waits 16 ms is skipped. React answers between them. */
async function crank(ms) {
  for (const w of windows()) w.__clock.step(ms);
  await window.__clock.rest(0);
  for (const w of windows()) w.__clock.hold();
}
const pending = () => windows().flatMap((w) => [...w.document.images]).filter((i) => {
  const r = i.getBoundingClientRect(), v = i.ownerDocument.defaultView;
  return r.width && r.bottom > 0 && r.top < v.innerHeight && r.right > 0 && r.left < v.innerWidth && !(i.complete && i.naturalWidth);
});
export async function loaded() { for (let k = 0; k < 400 && pending().length; k++) await window.__clock.rest(25); if (pending().length) throw new Error("did not load: " + pending().map((i) => i.src)); }

export async function openSite(path, { store = {} } = {}) {
  localStorage.setItem("wti:v2", JSON.stringify(store));
  sessionStorage.setItem("wti:intro", "1");
  const f = $("iframe");
  await new Promise((r) => { f.onload = r; f.src = path; });
  f.contentWindow.document.documentElement.style.scrollBehavior = "auto";
  const s = f.contentWindow.document.createElement("style");
  s.textContent = "::-webkit-scrollbar{display:none}";
  f.contentWindow.document.head.append(s);
  // the motion library arrives over the (real) network: the opening may only start once it is here
  for (let i = 0; !f.contentWindow.document.documentElement.classList.contains("gsap14"); i++) { if (i > 1500) throw new Error("the site's motion never loaded"); await crank(4); await window.__clock.rest(10); }
}

/** The finger: glides to a control in the site during `lead` seconds, presses it at `at`. */
const taps = [];
export function tap(at, find, lead = 0.55) { taps.push({ at, find, lead }); }
function finger(t) {
  const dot = $(".finger"); if (!dot) return;
  let show = 0, press = 0;
  for (const p of taps) {
    if (t < p.at - p.lead || t > p.at + 0.35) continue;
    if (t <= p.at || !p.xy) {
      const el = p.find(); if (!el) { if (t >= p.at) throw new Error(`tap at ${p.at}s: nothing to press`); continue; }
      const f = $("iframe"), b = f.getBoundingClientRect(), k = b.width / f.offsetWidth, r = el.getBoundingClientRect();
      p.xy = [b.left + (r.left + r.width / 2) * k, b.top + (r.top + r.height / 2) * k];
    }
    if (t >= p.at && !p.done) { p.done = true; const el = p.find(); if (!el) throw new Error(`tap at ${p.at}s: nothing to press`); el.click(); }
    const come = out(part(t, p.at - p.lead, p.at - 0.08));
    show = Math.min(come, 1 - part(t, p.at + 0.12, p.at + 0.35)); press = 1 - Math.abs(part(t, p.at - 0.1, p.at + 0.2) * 2 - 1);
    dot.style.left = `${p.xy[0] + (1 - come) * 70}px`; dot.style.top = `${p.xy[1] + (1 - come) * 110}px`;
  }
  dot.style.opacity = show; dot.style.scale = 1 - press * 0.28;
}

export function film({ seconds, boot, cues = [], draw = () => {} }) {
  const left = [...cues];
  let t = 0;
  window.__film = {
    seconds,
    async boot() { await document.fonts.ready; if (boot) await boot(); draw(0); finger(0); await loaded(); await window.__clock.painted(); },
    async next(dt) {
      t += dt;
      while (left.length && left[0][0] <= t) await left.shift()[1]();
      finger(t); draw(t);
      const n = Math.max(1, Math.round(dt * 1000 / 17));
      for (let i = 0; i < n; i++) await crank(dt * 1000 / n);
      await loaded(); await window.__clock.painted();
    },
  };
}
