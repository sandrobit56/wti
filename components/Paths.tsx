/**
 * File:        components/Paths.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-27
 * Version:     2026-12-27: speaks English under /en (components/Lang.tsx). v14.3 (2026-12-24): v14.2 joined with Sandro's review: text left, plate right; the picked district is
 *              shown and can be changed; rows without numbers; the map row also shows when nothing is near.
 *              The courier now drives along the edge of the next section (Bites.tsx); its clouds are gone.
 *              v14.2 (2026-12-23): one form = one job. The way switch is two words, not a pill; at most one
 *              button at a time ("აირჩიე უბანი" before a place); "იპოვე რუკაზე" is the index's last row
 *              ("მეტი რუკაზე ↗"), the duplicate "შეუკვეთე" button is gone, share is a bare icon by the title.
 *              v14.1 (2026-12-22): one distance rule (lib/distance.ts) — 999.6 m reads "1.0 კმ", not "1000 მ".
 *              v14.0 (2026-12-19): calmer — one way switch, an index of three places (number · name · big
 *              distance), one primary button and a share icon; the dish name is written along the plate's rim;
 *              the plate/map switch and the source line are gone (the map link is the primary button).
 *              v13.1 (2026-12-19): hovering a place shows the dish beside the cursor (quynh.moe). v13 polish: shorter copy, the hero's cut-out travels onto this plate, place picker is a secondary button. copy without the wheel (2026-12-18). v7.9 — v12: the empty-state button loses its arrow (Figma 334:1736); v7.8 — ♥ on a venue's details (v12a accounts); v7.7 — Figma 277:2: soft pink cloud at the bottom-left, courier rides above it; was v7.6 — report link in venue details; was v7.5 — venue rows show match basis (✓ name / category guess) + source line; was v7.4 — venue rows go through lib/offers.ts (sponsored rows are always marked "რეკლამა");
 *              delivery links come from the provider adapters. v7.3 — fits one screen: the plate/map column scales with the viewport height (--k,
 *              around the plate centre, so rings stay concentric); denser left column. v7.2 — "each" table mode: every person's dish as a chip; the active chip drives
 *              venues and the map; ordering lists the table's different dishes. v7.1 — round map in the plate's exact place (symmetry with the background rings);
 *              the same 5 venues in list and map; the picked venue opens inside its row; calendar
 *              removed; share sits next to the main button. v7.0: plate/map toggle. Was v6.1 — Figma 211:8: round dish on a plate photo, coral name pill, courier statue;
 *              v6.0 — Figma 191:615: title + switch + venue rows + one button on the left,
 *              the dish photo with a coral name bar on the right; no labels, strips or tiles.
 *              v5.2 chapter label, lead line, three ways; v5.1 one-strip title; v5.0 — one result card: dish photo + name on the left, way / main action /
 *              places on the right; clear empty state. (v4 stacked 9 centred blocks.)
 *              v4.1 — collage: a marble hand offers the dish, the name is a paper strip;
 *              v4.0 — one object, one choice, one button (Sandro's UX review: 4 boxes,
 *              5 buttons, 5 links and 6 moving illustrations slowed the decision down).
 *              (v3.0 — three cards: read / go / order)
 * Description: Section 2, "სად შეჭამ?". The dish the wheel picked lands on a plate in the
 *              centre (its 3D sticker drops in as the section scrolls into view — the link
 *              from the wheel above). Under it: a two-way switch (მიდი / გამოიძახე), ONE main
 *              button for the chosen way, and at most three quiet rows (nearest venues, or the
 *              other delivery apps). Blogs are not built yet → one honest line, no empty card.
 *              Group mode: the line names the shared venue type and the group's dishes.
 */
"use client";

import { distParts } from "@/lib/distance.ts";
import { deliveryLinks } from "@/lib/integrations/delivery.ts";
import { mergePlacements, type Placement } from "@/lib/offers.ts";
import Image from "next/image";
import { useEffect, useState } from "react";
import { shareText } from "@/lib/share.ts";
import type { Dish } from "@/lib/catalog.ts";
import { dishImage } from "@/lib/cutouts.ts";
import { Lines } from "./Lines";
import { useT } from "./Lang";
import { mapsDirectionsUrl, mapsSearchUrl, type RadiusKm, type VenueMatch } from "@/lib/places.ts";
import { MY_LOCATION, type Place } from "./FilterPanel";

// WebGL map: client-only and loaded on demand, so the page's first paint doesn't pay for it

const NO_OFFERS: Placement<VenueMatch>[] = [];   // filled from the offers API once partners exist (roadmap v12)

async function share(text: string, url: string): Promise<"shared" | "copied"> {
  if (navigator.share) { await navigator.share({ text, url }); return "shared"; }
  await navigator.clipboard.writeText(`${text} ${url}`); return "copied";
}

export type VenueState =
  | { kind: "no-place" }
  | { kind: "loading" }
  | { kind: "ready"; venues: VenueMatch[] }
  | { kind: "error"; message: string };

type Way = "go" | "order";

/** Group mode summary from the wheel: everyone's dishes and the venue type they share. */
export type GroupPick = { dishes: string[]; summary: string; searchTerm: string | null };

export type TableDish = { name: string; dish: Dish };   // a person and the dish the wheel gave them
type Props = { dish: Dish | null; table: TableDish[] | null; place: Place | null; radius: RadiusKm; group: GroupPick | null; onPickPlace: () => void; onSpin: () => void };


/** Nearby venues for a dish (≤6). Network subscription: setState only in callbacks. */
export function useNearbyVenues(dish: Dish | null, place: Place | null, radius: RadiusKm, limit = 6): VenueState {
  const key = dish && place ? `${dish.slug}|${place.center.lat}|${place.center.lng}|${radius}|${limit}` : null;
  const [fetched, setFetched] = useState<{ key: string; state: VenueState } | null>(null);
  useEffect(() => {
    if (!key || !dish || !place) return;
    const ctrl = new AbortController();
    const q = new URLSearchParams({ dish: dish.slug, lat: String(place.center.lat), lng: String(place.center.lng), r: String(radius), limit: String(limit) });
    fetch(`/api/venues?${q}`, { signal: ctrl.signal })
      .then((res) => {
        // the user sees a sentence, the console keeps the code
        if (!res.ok) { console.warn("[venues]", res.status); throw new Error(res.status === 429 ? "ბევრი მოთხოვნაა — სცადე ერთ წუთში" : "სცადე ცოტა ხანში"); }
        return res.json();
      })
      .then((j) => setFetched({ key, state: { kind: "ready", venues: j.venues } }))
      .catch((e: Error) => { if (e.name !== "AbortError") setFetched({ key, state: { kind: "error", message: e instanceof TypeError ? "კავშირი ვერ დამყარდა" : e.message } }); });
    return () => ctrl.abort();
  }, [key, dish, place, radius, limit]);
  return !place ? { kind: "no-place" } : fetched?.key === key ? fetched.state : { kind: "loading" };
}

/** For GoogleNearby / ResultModal: the rule itself lives in lib/distance.ts, the unit is translated here. */
export const km = (d: number, t: (ka: string) => string) => { const p = distParts(d); return `${p.value} ${t(p.unit)}`; };

/** Scale for the right column so the whole section fits the viewport. Card coordinates: the plate
 *  centre sits 314px below the card top, the switch's bottom is 314 + 284k + 48; the card starts
 *  96px below the section top (header clearance), and we keep 24px of air at the bottom. */
function useFitScale(): number {
  const [k, setK] = useState(1);
  useEffect(() => {
    const fit = () => setK(Math.max(0.6, Math.min(1, (window.innerHeight - 96 - 314 - 48 - 24) / 284)));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return k;
}

/** quynh.moe's hover image: over a place, the dish follows the cursor (mouse only, never on touch). */
function Peek({ on, src }: { on: boolean; src: string }) {
  const [pos, setPos] = useState({ x: -999, y: -999 });
  useEffect(() => {
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") setPos({ x: e.clientX, y: e.clientY }); };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={on ? "peek14 is-on" : "peek14"} src={src} alt="" aria-hidden="true" style={{ translate: `${pos.x + 24}px ${pos.y - 80}px` }} />;
}

export function Paths({ dish: single, table, place, radius, group, onPickPlace, onSpin }: Props) {
  const { lang, t, href } = useT();
  const k = useFitScale();
  const [active, setActive] = useState(0);
  const seat = table ? Math.min(active, table.length - 1) : 0;   // the table can shrink under us
  const dish = table ? table[seat].dish : single;
  const [way, setWay] = useState<Way>("go");
  const [peek, setPeek] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const venues = useNearbyVenues(dish, place, radius, 5);
  const nearArea = place && place.label !== MY_LOCATION ? place.label : null;
  const term = group?.searchTerm ?? dish?.search ?? "";
  const delivery = deliveryLinks({ district: place?.wolt ?? null, surface: "paths" });
  const all = venues.kind === "ready" ? venues.venues : [];
  const organic = all.slice(0, 3);
  // paid placements go through one rule set (lib/offers.ts); none are sold yet, so this is the organic list
  const ranked = mergePlacements(organic, NO_OFFERS, (v) => v.id, () => true);
  const near = ranked.map((r) => r.item);

  const onShare = async () => {
    if (!dish) return;
    try { setNote((await share(shareText(t(dish.name), null, lang), lang === "ka" ? location.origin : location.origin + href("/"))) === "copied" ? t("ბმული დაკოპირდა") : null); }
    catch (e) { if ((e as Error).name !== "AbortError") setNote(t("გაზიარება ვერ მოხერხდა")); }
  };

  // the list's last row, not another button; it stays useful when nothing is near or the search failed
  const more = dish && way === "go" && place && venues.kind !== "loading" ? mapsSearchUrl(term, nearArea) : null;

  return (
    <section className="paths9 sect" id="paths" aria-labelledby="paths-title">
      <div className="paths9__card" style={{ ["--k" as string]: k }}>
        {/* drawn inside the card so the rings share the plate/map centre at every viewport width */}
        <Lines kind="plate" className="lines9--anchored" />
        <div className="paths9__how">
          <div className="paths9__head">
            <h2 id="paths-title" className="title9">{t("სად შეჭამ?")}</h2>
            {dish && (
              <button type="button" className="paths9__share" onClick={onShare} aria-label={t("გაუზიარე")} title={t("გაუზიარე")}>
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            )}
          </div>
          {!dish ? (
            <>
              <p className="paths9__hint">{t("ჯერ კერძი აირჩიე.")}</p>
              <button className="btn9" onClick={onSpin}>{t("აირჩიე კერძი")}</button>
            </>
          ) : (
            <>
              <div className="seg9" role="radiogroup" aria-label={t("როგორ")}>
                <button role="radio" aria-checked={way === "go"} className={way === "go" ? "on" : ""} onClick={() => setWay("go")}>{t("მივალ")}</button>
                <button role="radio" aria-checked={way === "order"} className={way === "order" ? "on" : ""} onClick={() => setWay("order")}>{t("შევუკვეთავ")}</button>
              </div>
              {table && (
                <div className="paths9__tablebox">
                  <ul className="paths9__table" role="radiogroup" aria-label={t("სუფრის კერძები")}>
                    {table.map((s, i) => (
                      <li key={i}><button role="radio" aria-checked={i === seat} className={i === seat ? "on" : ""} onClick={() => setActive(i)}>
                        {t(s.dish.name)} <span>{s.name}</span>
                      </button></li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="paths9__act">
                {way === "go" && !place && (
                  <div className="paths14__ask">
                    <p>{t("აირჩიე უბანი და გაჩვენებთ უახლოეს ადგილებს.")}</p>
                    <button type="button" className="btn9" onClick={onPickPlace}>{t("აირჩიე უბანი")}</button>
                  </div>
                )}
                {way === "go" && place && (
                  <p className="paths14__where">
                    <span>{t(place.label)} · {t("{r} კმ", { r: radius })}</span>
                    <button type="button" onClick={onPickPlace}>{t("შეცვალე")}</button>
                  </p>
                )}
                {/* the rows are the actions: a place opens directions, an app opens the app */}
                {(way === "order" || place) && (
                  <ol className="idx14">
                    {way === "go" && venues.kind === "loading" && <li className="idx14__note">{t("ვეძებ…")}</li>}
                    {way === "go" && venues.kind === "error" && <li className="idx14__note">{t(venues.message)}</li>}
                    {way === "go" && venues.kind === "ready" && near.length === 0 && <li className="idx14__note">{t("{r} კმ-ში არაფერია", { r: radius })}</li>}
                    {way === "go" && ranked.map(({ item: v, sponsor }) => (
                      <li key={v.id}>
                        <a className="idx14__row" href={mapsDirectionsUrl(v)} target="_blank" rel="noreferrer" onPointerEnter={() => setPeek(true)} onPointerLeave={() => setPeek(false)}>
                          <b>{v.name}{sponsor && <em className="ad9">{t("რეკლამა")}</em>}</b>
                          <span>{distParts(v.distanceKm).value}<i>{t(distParts(v.distanceKm).unit)}</i></span>
                        </a>
                      </li>
                    ))}
                    {more && (
                      <li><a className="idx14__row idx14__more" href={more} target="_blank" rel="noreferrer"><b>{near.length ? t("მეტი რუკაზე") : t("ნახე რუკაზე")}</b><span>↗</span></a></li>
                    )}
                    {way === "order" && delivery.map((d) => (
                      <li key={d.id}>
                        <a className="idx14__row" href={d.url} target="_blank" rel="noreferrer"><b>{d.name}</b><span>↗</span></a>
                      </li>
                    ))}
                  </ol>
                )}
                {group && <p className="paths9__group">{group.dishes.join(" · ")}</p>}
                {note && <p className="paths9__note" role="status">{note}</p>}
              </div>
            </>
          )}
        </div>

        {/* Figma 211:100: the dish served on a ceramic plate; its name is written along the rim, not in a pill */}
        <figure className={dish ? "dish9" : "dish9 dish9--empty"}>
          <Image className="dish9__rim" src="/fig/plate-rim.webp" alt="" aria-hidden="true" width={1233} height={1252} sizes="(max-width: 760px) 92vw, 493px" />
          <div className="dish9__food">
            {dish && <Image key={dish.slug} className="dish9__photo" src={dishImage(dish.slug).src} alt={t(dish.name)} width={726} height={726} sizes="(max-width: 760px) 70vw, 363px" />}
          </div>
          <svg className="dish9__name" viewBox="0 0 200 200" aria-hidden="true">
            <defs><path id="dish9-arc" d="M22 100 a78 78 0 0 0 156 0" /></defs>
            <text><textPath href="#dish9-arc" startOffset="50%" textAnchor="middle" key={dish?.slug ?? "none"}>{t(dish ? dish.name : "შენი კერძი")}</textPath></text>
          </svg>
          <figcaption className="sr-only"><h3>{t(dish ? dish.name : "შენი კერძი")}</h3></figcaption>
        </figure>
      </div>
      {dish && <Peek on={peek} src={dishImage(dish.slug).src} />}
    </section>
  );
}
