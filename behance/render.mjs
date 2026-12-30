/**
 * File:        behance/render.mjs
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-30
 * Version:     v2.1 — waits for the page script (window fonts come from Google Fonts). v2.0 — pictures and films share one numbered folder, behance/upload; the wall of dishes. v1.0
 * Description: Turns behance/src/*.html into the images Behance wants: one 2800px-wide JPG per
 *              section (shown at 1400), plus the project cover. Run: node behance/render.mjs
 *              Needs Google Chrome; uses its own empty profile, never yours.
 */
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DISHES } from "../lib/catalog.ts";
import { dishImage } from "../lib/cutouts.ts";

const DIR = import.meta.dirname, PORT = 9345;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(join(DIR, "upload"), { recursive: true });
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "wti-"))}`, "--no-first-run", "--hide-scrollbars", "--allow-file-access-from-files", "about:blank"], { stdio: "ignore" });
try {
  for (let i = 0; ; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { if (i > 60) throw new Error("Chrome did not start"); await wait(250); } }
  const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0; const open = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); open.get(m.id)?.(m); open.delete(m.id); };
  const send = (method, params = {}) => new Promise((ok, bad) => { open.set(++id, (m) => (m.error ? bad(new Error(`${method}: ${m.error.message}`)) : ok(m.result))); ws.send(JSON.stringify({ id, method, params })); });
  const load = async (file, width, height, scale) => {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: false });
    await send("Page.navigate", { url: `file://${join(DIR, "src", file)}` });
    await wait(1500);
    const r = await send("Runtime.evaluate", { awaitPromise: true, returnByValue: true, expression: `(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));return [...document.querySelectorAll("section")].map(s=>{const b=s.getBoundingClientRect();return{id:s.id,n:s.dataset.n,x:0,y:b.top+scrollY,width:b.width,height:b.height}})})()` });
    if (r.exceptionDetails) throw new Error(`${file}: an image or font did not load`);
    return r.result.value;
  };
  const save = async (name, { x, y, width, height }) => {
    const r = await send("Page.captureScreenshot", { format: "jpeg", quality: 90, captureBeyondViewport: true, clip: { x, y, width, height, scale: 1 } });
    writeFileSync(join(DIR, "upload", name), Buffer.from(r.data, "base64"));
    console.log(name, Math.round(width * 2), "×", Math.round(height * 2));
  };
  await send("Page.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.DISHES=${JSON.stringify(DISHES.map((d) => dishImage(d.slug).src))}` });
  const sections = await load("index.html", 1400, 1000, 2);
  for (const s of sections) await save(`${s.n}-${s.id}.jpg`, s);
  const [cover] = await load("cover.html", 808, 632, 2);
  await save("00-project-cover.jpg", cover);
} finally { chrome.kill(); }
