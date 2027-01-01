/**
 * File:        scripts/cutouts/build.mjs
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Jarmelishvili
 * Date:        2026-12-30
 * Version:     v1.2 — khashi, pkhali and poke from better photos. v1.1 khinkali, shawarma; plain recipes
 * Description: Makes public/cutouts/v4/*.webp (720px) from public/photos and keeps the credits in
 *              data/cutouts.json in step with the photo really used. macOS only (Vision).
 *              New pictures under an old address stay hidden behind image caches: raise DIR
 *              (v5 …) when the pictures change on the live site, and delete the old folder.
 *              node scripts/cutouts/build.mjs [slug …]      no slugs = all dishes
 *
 *   Recipe per dish, in pixels of the original photo:
 *     photo    file name in public/photos without extension
 *     ellipse  [cx, cy, rx, ry, degrees] keep only this (a plate the photo frame cuts off)
 *     keep     polygon to keep · drop: polygons to remove (a drink, a hand, a label)
 *     crop     [left, top, width, height] cut the photo first, so the plate is not lifted with the
 *              food; the other numbers are then pixels of this crop
 *     round    true = plain ellipse crop of the photo, no subject lifting
 *     plain    true = no subject lifting, only the shape above
 *     smooth   true = round the corners of keep (a leaf, not a paper cut)
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const SIZE = 720, PAD = 8, DIR = "cutouts/v4";
const RECIPES = {
  bibimbap: { photo: "Bibimbap" },
  brunch: { photo: "Eggs_Benedict" },
  burger: { photo: "Hamburger" },
  burrito: { photo: "Burrito", drop: [[[355, 0], [700, 0], [700, 175], [640, 175], [560, 118], [440, 98], [355, 90]]] },
  cake: { photo: "Cheesecake" },
  chakapuli: { photo: "Chakapuli", round: true, ellipse: [478, 655, 470, 470] },
  chakhokhbili: { photo: "Chakhokhbili", ellipse: [488, 356, 424, 333] },
  chashushuli: { photo: "Chashushuli", ellipse: [250, 350, 204, 134] },
  chikhirtma: { photo: "Chikhirtma" },
  chinese: { photo: "Mapo_tofu" },
  curry: { photo: "Korma" },
  doner: { photo: "I_skender_kebap" },
  donut: { photo: "Doughnut" },
  "dumplings-asian": { photo: "Xiaolongbao" },
  elarji: { photo: "Elarji", round: true, ellipse: [450, 1000, 330, 330] },
  falafel: { photo: "Falafel", round: true, ellipse: [480, 270, 266, 266] },
  "fried-chicken": { photo: "Fried_chicken" },
  "georgian-breakfast": { photo: "Shakshouka", ellipse: [490, 365, 415, 350] },
  "georgian-sweets": { photo: "Churchkhela", round: true, ellipse: [580, 320, 265, 265] },
  "hot-dog": { photo: "Hot_dog" },
  hummus: { photo: "Hummus" },
  "ice-cream": { photo: "Sundae", keep: [[100, 190], [340, 190], [340, 320], [240, 505], [248, 535], [282, 570], [280, 581], [146, 581], [144, 570], [180, 535], [188, 505], [100, 320]] },
  "japanese-hot": { photo: "Tonkatsu", drop: [[[960, 256], [890, 264], [850, 310], [790, 350], [752, 405], [752, 445], [960, 445]]] },
  khachapuri: { photo: "Khachapuri", ellipse: [584, 338, 243, 236] },
  kharcho: { photo: "Kharcho" },
  khashi: { photo: "Khashi_herbs", plain: true, ellipse: [588, 574, 580, 278, -4.5] },
  khinkali: { photo: "Khinkali_clay", ellipse: [782, 645, 764, 632] },
  "korean-chicken": { photo: "Yangnyeom_chicken" },
  kubdari: { photo: "Kubdari" },
  kupati: { photo: "Kupati", ellipse: [340, 256, 290, 166, 8] },
  lahmacun: { photo: "Lahmacun" },
  lobiani: { photo: "Lobiani", ellipse: [480, 330, 478, 306] },
  lobio: { photo: "Lobio", ellipse: [400, 358, 352, 352] },
  mchadi: { photo: "Mchadi" },
  mtsvadi: { photo: "Mtsvadi" },
  ojakhuri: { photo: "Ojakhuri", drop: [[[330, 0], [640, 0], [640, 78], [560, 74], [430, 74], [330, 86]]] },
  "pad-thai": { photo: "Pad_thai" },
  pasta: { photo: "Spaghetti_aglio_e_olio" },
  pelmeni: { photo: "Pelmeni", ellipse: [483, 335, 478, 312] },
  pho: { photo: "Pho", keep: [[0, 420], [50, 360], [160, 296], [240, 258], [330, 246], [420, 250], [490, 280], [560, 330], [606, 410], [600, 500], [530, 575], [500, 630], [420, 664], [310, 692], [190, 670], [130, 620], [0, 560]] },
  pizza: { photo: "Pizza_Margherita" },
  pkhali: { photo: "Pkhali_cabbage", plain: true, smooth: true, keep: [[14, 322], [52, 284], [80, 300], [92, 318], [118, 270], [134, 196], [160, 186], [158, 144], [215, 142], [236, 100], [262, 90], [288, 104], [300, 142], [342, 138], [366, 100], [384, 98], [402, 126], [440, 116], [470, 86], [498, 74], [504, 96], [540, 64], [600, 44], [660, 38], [720, 48], [768, 84], [800, 122], [834, 168], [866, 140], [888, 152], [912, 120], [930, 122], [942, 146], [980, 154], [966, 190], [968, 212], [1000, 200], [1012, 172], [1050, 166], [1100, 142], [1122, 160], [1142, 166], [1160, 140], [1200, 142], [1238, 126], [1266, 118], [1262, 170], [1274, 220], [1258, 280], [1272, 340], [1256, 400], [1270, 450], [1252, 510], [1262, 560], [1234, 592], [1206, 640], [1200, 696], [1172, 722], [1140, 716], [1136, 770], [1112, 740], [1088, 742], [1060, 700], [1026, 702], [1034, 760], [1048, 806], [1020, 850], [1000, 836], [990, 880], [960, 905], [930, 880], [905, 925], [860, 915], [815, 945], [770, 925], [720, 948], [670, 922], [610, 935], [560, 912], [515, 935], [470, 915], [430, 940], [385, 915], [330, 925], [285, 928], [240, 950], [190, 938], [150, 948], [128, 905], [100, 870], [84, 810], [78, 750], [52, 712], [16, 690], [30, 640], [12, 590], [24, 530], [10, 470], [22, 410], [10, 365]] },
  poke: { photo: "Poke_salmon", round: true, ellipse: [520, 399, 327, 327] },
  ramen: { photo: "Ramen" },
  risotto: { photo: "Risotto", round: true, ellipse: [530, 325, 310, 310] },
  "salad-bowl": { photo: "Caesar_salad" },
  sandwich: { photo: "Sandwich", keep: [[60, 90], [300, 40], [390, 45], [560, 180], [640, 270], [680, 350], [760, 392], [860, 440], [850, 560], [740, 640], [670, 690], [470, 575], [330, 482], [90, 420]] },
  satsivi: { photo: "Satsivi" },
  seafood: { photo: "Fish_and_chips", ellipse: [511, 325, 412, 318] },
  shawarma: { photo: "Shawarma_wrap", plain: true, keep: [[122, 385], [132, 345], [160, 315], [215, 298], [262, 296], [292, 284], [284, 250], [272, 212], [282, 193], [318, 198], [345, 212], [354, 165], [372, 118], [420, 82], [490, 62], [550, 68], [620, 100], [700, 145], [770, 178], [850, 222], [930, 268], [1000, 312], [1040, 370], [1062, 450], [1066, 540], [1052, 625], [1025, 668], [960, 648], [880, 628], [790, 612], [715, 598], [668, 592], [690, 645], [712, 705], [745, 765], [772, 825], [784, 880], [772, 930], [738, 965], [690, 990], [625, 994], [560, 972], [500, 952], [440, 935], [392, 905], [372, 918], [335, 912], [290, 888], [250, 862], [226, 825], [212, 785], [190, 725], [172, 650], [156, 560], [146, 480], [132, 430]] },
  shkmeruli: { photo: "Shkmeruli", ellipse: [524, 322, 362, 294] },
  "smoothie-bowl": { photo: "Granola" },
  soup: { photo: "Solyanka" },
  steak: { photo: "Steak", crop: [120, 225, 660, 440], drop: [[[545, 440], [590, 340], [606, 300], [606, 0], [660, 0], [660, 440]]] },
  sushi: { photo: "Sushi" },
  syrniki: { photo: "Syrniki", ellipse: [480, 300, 478, 285] },
  tacos: { photo: "Taco", keep: [[30, 400], [50, 215], [200, 170], [340, 195], [360, 90], [470, 20], [640, 25], [740, 110], [750, 235], [860, 255], [950, 400], [940, 500], [860, 590], [640, 612], [540, 565], [470, 585], [400, 575], [360, 622], [250, 560], [110, 500]] },
  tolma: { photo: "Dolma" },
  wok: { photo: "Chow_mein" },
};

const root = new URL("../../", import.meta.url).pathname;
const PHOTOS = join(root, "public/photos");
const files = readdirSync(PHOTOS);
const fileOf = (name) => {
  const f = files.find((x) => x.replace(/\.\w+$/, "") === name);
  if (!f) throw new Error(`no photo ${name}`);
  return f;
};
const credits = Object.values(JSON.parse(readFileSync(join(root, "data/photos.json"), "utf8")));

const want = process.argv.slice(2);
for (const s of want) if (!RECIPES[s]) throw new Error(`no recipe for ${s}`);
const slugs = want.length ? want : Object.keys(RECIPES);

const tmp = mkdtempSync(join(tmpdir(), "wti-cut-"));
try {
  mkdirSync(join(root, "public", DIR), { recursive: true });
  const lift = [];
  for (const s of slugs.filter((x) => !RECIPES[x].round && !RECIPES[x].plain)) {
    const { photo, crop } = RECIPES[s], from = join(PHOTOS, fileOf(photo));
    if (!crop) { lift.push(from); continue; }
    const [left, top, width, height] = crop;
    await sharp(from).rotate().extract({ left, top, width, height }).png().toFile(join(tmp, `crop-${photo}.png`));
    lift.push(join(tmp, `crop-${photo}.png`));
  }
  if (lift.length) execFileSync("swift", [join(root, "scripts/cutouts/foreground.swift"), tmp, ...lift], { stdio: ["ignore", "ignore", "inherit"] });
  for (let i = 0; i < slugs.length; i += 6) await Promise.all(slugs.slice(i, i + 6).map(cut));
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

const table = JSON.parse(readFileSync(join(root, "data/cutouts.json"), "utf8"));
for (const s of slugs) {
  const src = `/photos/${fileOf(RECIPES[s].photo)}`;
  const c = credits.find((p) => p.src === src);
  if (!c?.author || !c.license || !c.source) throw new Error(`${s}: ${src} has no full credit`);
  table[s] = { author: c.author, license: c.license, mode: RECIPES[s].round ? "round" : "cut", source: c.source, src: `/${DIR}/${s}.webp` };
}
writeFileSync(join(root, "data/cutouts.json"), JSON.stringify(Object.fromEntries(Object.entries(table).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1) + "\n");
console.log(`${slugs.length} cut-outs`);

// a closed curve through the middle of every side, with the corners as control points
function curve(p) {
  const mid = (a, b) => `${(a[0] + b[0]) / 2},${(a[1] + b[1]) / 2}`;
  return `M${mid(p.at(-1), p[0])}` + p.map((q, i) => `Q${q.join(",")} ${mid(q, p[(i + 1) % p.length])}`).join("") + "Z";
}

async function cut(slug) {
  const r = RECIPES[slug];
  const input = r.round || r.plain ? join(PHOTOS, fileOf(r.photo)) : join(tmp, `${r.crop ? "crop-" : ""}${r.photo}.png`);
  const { data: rgba, info } = await sharp(input).rotate().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;

  // the shape: white where the dish may stay
  const pts = (p) => p.map((q) => q.join(",")).join(" ");
  const [cx, cy, rx, ry, deg = 0] = r.ellipse ?? [];
  const keep = r.ellipse ? `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${deg} ${cx} ${cy})" fill="#fff"/>`
    : r.keep && r.smooth ? `<path d="${curve(r.keep)}" fill="#fff"/>`
    : r.keep ? `<polygon points="${pts(r.keep)}" fill="#fff"/>` : `<rect width="${w}" height="${h}" fill="#fff"/>`;
  const drop = (r.drop ?? []).map((p) => `<polygon points="${pts(p)}" fill="#000"/>`).join("");
  const shape = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#000"/>${keep}${drop}</svg>`))
    .extractChannel(0).raw().toBuffer();

  const alpha = Buffer.alloc(w * h);
  for (let i = 0; i < w * h; i++) alpha[i] = Math.round((rgba[i * 4 + 3] * shape[i]) / 255);
  // soften jagged steps, then pull the edge in by about a pixel so no old background shows
  const soft = await sharp(alpha, { raw: { width: w, height: h, channels: 1 } }).blur(1.6).extractChannel(0).raw().toBuffer();
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let i = 0; i < w * h; i++) {
    const a = Math.max(0, Math.min(255, Math.round((soft[i] - 120) * 2.2)));
    rgba[i * 4 + 3] = Math.min(a, alpha[i]);
    if (rgba[i * 4 + 3] > 40) { const x = i % w, y = (i / w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  if (x1 <= x0) throw new Error(`${slug}: nothing left after cutting`);
  const dish = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 })
    .resize(SIZE - 2 * PAD, SIZE - 2 * PAD, { fit: "contain", background: "#0000" })
    .extend({ top: PAD, bottom: PAD, left: PAD, right: PAD, background: "#0000" })
    .webp({ quality: 84, alphaQuality: 90 }).toBuffer();
  writeFileSync(join(root, "public", DIR, `${slug}.webp`), dish);
}
