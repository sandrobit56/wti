/**
 * File:        behance/film.mjs
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-30
 * Version:     v1.0
 * Description: Films behance/src/films/NN-name.html into behance/upload/NN-name.mp4 (1920 × 1080, 60 fps, silent).
 *              The films hold the real site in a frame, so first: npm run build && npx next start -p 3100, then
 *                node behance/film.mjs                 every film, all at once
 *                node behance/film.mjs 06-dish         one film
 *                node behance/film.mjs 06-dish --look  only a picture every half second, into .film-look/
 *              Needs macOS (its video encoder) and Google Chrome; uses empty profiles, never yours.
 */
import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer, request } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize } from "node:path";

const DIR = import.meta.dirname, ROOT = join(DIR, ".."), SITE = 3100, PORT = 3210, FPS = 60;
const look = process.argv.includes("--look"), names = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const all = readdirSync(join(DIR, "src/films")).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5)).sort();
for (const n of names) if (!all.includes(n)) throw new Error(`unknown film ${n}: ${all.join(", ")}`);
if (!(await fetch(`http://localhost:${SITE}/en`).catch(() => null))?.ok) throw new Error(`start the site first: npx next start -p ${SITE}`);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".webp": "image/webp", ".svg": "image/svg+xml", ".png": "image/png" };

// one address for the film pages and the site, so a film may reach into its frame; the site's own headers forbid framing
const server = createServer((q, r) => {
  const path = decodeURIComponent(new URL(q.url, "http://x").pathname);
  const local = path.startsWith("/_film/") ? join(DIR, "src/films", normalize(path.slice(6))) : path.startsWith("/_nm/") ? join(ROOT, "node_modules", normalize(path.slice(4))) : null;
  if (local) { if (!existsSync(local)) { r.writeHead(404).end(); return; } r.writeHead(200, { "content-type": TYPES[extname(local)] ?? "application/octet-stream" }).end(readFileSync(local)); return; }
  q.pipe(request({ port: SITE, path: q.url, method: q.method, headers: { ...q.headers, host: `localhost:${SITE}` } }, (s) => {
    const h = { ...s.headers };
    for (const k of ["content-security-policy", "x-frame-options", "cross-origin-opener-policy", "strict-transport-security"]) delete h[k];
    r.writeHead(s.statusCode, h); s.pipe(r);
  }).on("error", () => r.destroy()));
}).listen(PORT);

let encoder;
if (!look) { encoder = join(mkdtempSync(join(tmpdir(), "wti-")), "encode"); execFileSync("swiftc", ["-O", "-o", encoder, join(DIR, "encode.swift")]); mkdirSync(join(DIR, "upload"), { recursive: true }); }
try { await Promise.all((names.length ? names : all).map((n) => shoot(n, 9360 + all.indexOf(n)))); } finally { server.close(); server.closeAllConnections(); }

async function shoot(name, port) {
  const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "wti-"))}`, "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
  const dir = look ? join(DIR, ".film-look", name) : mkdtempSync(join(tmpdir(), "wti-film-"));
  try {
    for (let i = 0; ; i++) { try { await fetch(`http://127.0.0.1:${port}/json/version`); break; } catch { if (i > 60) throw new Error("Chrome did not start"); await wait(250); } }
    const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((r) => { ws.onopen = r; });
    let id = 0; const open = new Map();
    ws.onmessage = (e) => { const m = JSON.parse(e.data); open.get(m.id)?.(m); open.delete(m.id); };
    const send = (method, params = {}) => new Promise((ok, bad) => { open.set(++id, (m) => (m.error ? bad(new Error(`${method}: ${m.error.message}`)) : ok(m.result))); ws.send(JSON.stringify({ id, method, params })); });
    const run = async (expression) => { const r = await send("Runtime.evaluate", { awaitPromise: true, returnByValue: true, expression }); if (r.exceptionDetails) throw new Error(`${name}: ${r.exceptionDetails.exception?.description}`); return r.result.value; };
    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    await send("Page.addScriptToEvaluateOnNewDocument", { source: readFileSync(join(DIR, "src/films/clock.js"), "utf8") });
    await send("Page.navigate", { url: `http://localhost:${PORT}/_film/${name}.html` });
    for (let i = 0; !(await run("!!window.__film")); i++) { if (i > 80) throw new Error(`${name}: the film page did not start`); await wait(100); }
    await run("__film.boot()");
    const frames = Math.round((await run("__film.seconds")) * FPS);
    rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    for (let i = 0; i < frames; i++) {
      if (i) await run(`__film.next(${1 / FPS})`);
      if (look && i % (FPS / 2)) continue;
      const r = await send("Page.captureScreenshot", { format: "jpeg", quality: look ? 80 : 96 });
      writeFileSync(join(dir, `${String(i).padStart(5, "0")}.jpg`), Buffer.from(r.data, "base64"));
    }
    if (look) { console.log(name, "looked at"); return; }
    const mp4 = join(dir, `${name}.mp4`);   // the encoder leaves a spare copy beside its file, so it works in here
    console.log(execFileSync(encoder, [dir, String(FPS), mp4]).toString().trim());
    copyFileSync(mp4, join(DIR, "upload", `${name}.mp4`));
    rmSync(dir, { recursive: true, force: true });
  } finally { chrome.kill(); }
}
