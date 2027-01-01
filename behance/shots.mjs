/**
 * File:        behance/shots.mjs
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Jarmelishvili
 * Date:        2026-12-30
 * Version:     v1.2 — the shared table lands on a dish that photographs well. v1.1 — ordering in and the shared table (en-m). v1.0
 * Description: Photographs the real site for the Behance case study: behance/src/shots/<lang>-<d|m>-<screen>.webp.
 *              First the production build on port 3100, then this, then render.mjs:
 *                npm run build && npx next start -p 3100
 *                node behance/shots.mjs            all four sets at once (en/ka × desktop/phone)
 *                node behance/shots.mjs en-m       one set
 *              Every set tells one story: the plate is spun until khinkali lands.
 *              Needs Google Chrome; uses empty profiles, never yours.
 */
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const OUT = join(import.meta.dirname, "src/shots"), SITE = "http://localhost:3100";
const SETS = ["en-d", "en-m", "ka-d", "ka-m"];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const want = process.argv.slice(2);
for (const s of want) if (!SETS.includes(s)) throw new Error(`unknown set ${s}, use ${SETS.join(" ")}`);
if (!(await fetch(SITE).catch(() => null))?.ok) throw new Error(`start the site first: npx next start -p 3100`);
await Promise.all((want.length ? want : SETS).map((s) => shoot(s, 9350 + SETS.indexOf(s))));

async function shoot(set, port) {
  const [lang, kind] = set.split("-"), phone = kind === "m";
  const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "wti-"))}`, "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
  try {
    for (let i = 0; ; i++) { try { await fetch(`http://127.0.0.1:${port}/json/version`); break; } catch { if (i > 60) throw new Error("Chrome did not start"); await wait(250); } }
    const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((r) => { ws.onopen = r; });
    let id = 0; const open = new Map();
    ws.onmessage = (e) => { const m = JSON.parse(e.data); open.get(m.id)?.(m); open.delete(m.id); };
    const send = (method, params = {}) => new Promise((ok, bad) => { open.set(++id, (m) => (m.error ? bad(new Error(`${method}: ${m.error.message}`)) : ok(m.result))); ws.send(JSON.stringify({ id, method, params })); });
    const run = async (code) => {
      const r = await send("Runtime.evaluate", { awaitPromise: true, returnByValue: true, expression: `(async()=>{const S=ms=>new Promise(r=>setTimeout(r,ms)),q=s=>document.querySelector(s),to=(e,k=0)=>{document.documentElement.style.scrollBehavior="auto";scrollTo(0,e.getBoundingClientRect().top+scrollY+k)};${code}})()` });
      if (r.exceptionDetails) throw new Error(`${set}: ${r.exceptionDetails.exception?.description}`);
      return r.result.value;
    };
    // a screen is ready when every picture on it has loaded; the short rest lets its fade-in finish
    const shot = async (name) => {
      const late = await run(`const left=()=>[...document.images].filter(i=>{const r=i.getBoundingClientRect(),o=getComputedStyle(i.parentElement).opacity;return o>0&&r.width&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth&&!(i.complete&&i.naturalWidth)}).map(i=>i.src); for(let k=0;k<80&&left().length;k++)await S(250); await S(900); return left()`);
      if (late.length) throw new Error(`${set}-${name}: did not load: ${late.join(", ")}`);
      const r = await send("Page.captureScreenshot", { format: "png" });
      await sharp(Buffer.from(r.data, "base64")).webp({ quality: 90 }).toFile(join(OUT, `${set}-${name}.webp`));
    };

    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", phone ? { width: 390, height: 844, deviceScaleFactor: 3, mobile: true } : { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false });
    if (phone) await send("Emulation.setTouchEmulationEnabled", { enabled: true });
    await send("Page.addScriptToEvaluateOnNewDocument", { source: `try{sessionStorage.setItem("wti:intro","1")}catch{}` });
    await send("Page.navigate", { url: SITE + (lang === "en" ? "/en" : "/") });
    await wait(5000);
    // the opening is over when the button is fully there and neither it nor the dishes have moved for 1.5 s
    await run(`const seen=e=>{let o=1;for(let n=e;n;n=n.parentElement)o*=+getComputedStyle(n).opacity;return o},look=()=>{const h=q(".hf12__hub14"),d=[...document.querySelectorAll(".hf12__dish.is-on")];if(!h||seen(h)<.99||d.length<12||d.some(e=>seen(e)<.99))return "";return [h,...d].map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width].map(Math.round)}).join()};
      let was="",calm=0;for(let k=0;k<100&&calm<5;k++){await S(300);const now=look();calm=now&&now===was?calm+1:0;was=now} if(calm<5)throw new Error("the opening never settled")`);
    await shot("hero");

    await run(`q(".hf12__tools button").click(); await S(300); [...document.querySelectorAll("#hf12-filters button")].find(b=>["Georgian","ქართული"].includes(b.textContent)).click(); await S(900)`);
    let landed = false;
    for (let i = 0; i < 70 && !landed; i++) landed = await run(`(q(".hf12__hub14")||[...document.querySelectorAll(".hf12__below .btn9--light")].pop()).click(); await S(4300); return ["Khinkali","ხინკალი"].includes(q(".hf12__dishname")?.textContent)`);
    if (!landed) throw new Error(`${set}: khinkali never landed, run this set again`);
    await wait(1500); await shot("landed");

    await run(`q(".hf12__below .btn9").click(); await S(2600); const b=[...document.querySelectorAll(".paths9 .btn9")].pop(); if(b){b.click(); await S(700); q(".place12__list button").click();} await S(4500)`); await shot("places");
    if (set === "en-m") await run(`[...document.querySelectorAll("#paths button")].find(b=>b.textContent.trim()==="Order in").click(); await S(1500)`).then(() => shot("order"));
    await run(`to(q("#persona")); await S(2500)`); await shot("persona");
    await run(`q(".parade14__cta").click(); await S(900)`); await shot("quiz");
    await run(`for(const i of [2,0,0,0,2,1,2]){document.querySelectorAll(".quiz__a")[i].click(); await S(300)} await S(4500)`); await shot("result");
    await run(`q(".dtag").click(); await S(1800)`); await shot("card");
    await run(`q(".bs__close").click(); await S(600); to(q("#join")); await S(2500)`); await shot("notebook");
    await run(`q(".nb12__book").click(); await S(2500); const e=q("#nb12-scene"); to(e,(e.offsetHeight-innerHeight)*.97); await S(3500)`); await shot("scene");
    if (set === "en-m") {   // three friends at one table: names, one dish to agree on, who pays
      const good = ["Khinkali", "Khachapuri", "Shawarma", "Pizza", "Burger", "Lobio", "Tolma", "Ramen", "Sushi", "Tacos"];
      let dish = "";
      for (let k = 0; k < 15 && !good.includes(dish); k++) {
        await send("Page.navigate", { url: `${SITE}/en` }); await wait(6000);
        await run(`q(".hf12__tools button:nth-child(2)").click(); await S(400); for(let i=0;i<2;i++){q(".hf12__add button").click(); await S(300)}
          for(const [i,n] of ["Nino","Luka"].entries()){const e=document.querySelectorAll(".hf12__names input")[i]; e.value=n; e.dispatchEvent(new FocusEvent("focusout",{bubbles:true})); await S(300)}`); await shot("table");
        await run(`q(".hf12__hub14").click(); await S(4500)`); await shot("agree");
        dish = await run(`return q(".hf12__dishname")?.textContent`);
      }
      if (!good.includes(dish)) throw new Error(`${set}: the table never landed on a good dish, run this set again`);
      await run(`q(".hf12__below .btn9").click(); await S(500); q(".hf12__below .btn9--light").click(); await S(7000)`); await shot("pays");
    }
    console.log(set, "done");
  } finally { chrome.kill(); }
}
