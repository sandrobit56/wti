/**
 * File:        components/Paths.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-19
 * Version:     v13.1 (2026-12-19): hovering a place shows the dish beside the cursor (quynh.moe). v13 polish: shorter copy, the hero's cut-out travels onto this plate, place picker is a secondary button. copy without the wheel (2026-12-18). v7.9 — v12: the empty-state button loses its arrow (Figma 334:1736); v7.8 — ♥ on a venue's details (v12a accounts); v7.7 — Figma 277:2: soft pink cloud at the bottom-left, courier rides above it; was v7.6 — report link in venue details; was v7.5 — venue rows show match basis (✓ name / category guess) + source line; was v7.4 — venue rows go through lib/offers.ts (sponsored rows are always marked "რეკლამა");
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

import { FavButton } from "./account/FavButton";
import { deliveryLinks } from "@/lib/integrations/delivery.ts";
import { mergePlacements, type Placement } from "@/lib/offers.ts";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { shareText } from "@/lib/share.ts";
import type { Dish } from "@/lib/catalog.ts";
import { dishImage } from "@/lib/cutouts.ts";
import { Lines } from "./Lines";
import { ReportButton } from "./ReportButton";
import { mapsDirectionsUrl, mapsSearchUrl, type RadiusKm, type VenueMatch } from "@/lib/places.ts";
import { MY_LOCATION, type Place } from "./FilterPanel";

// WebGL map: client-only and loaded on demand, so the page's first paint doesn't pay for it
const VenueMap = dynamic(() => import("./VenueMap"), { ssr: false, loading: () => <div className="map9 map9--loading">რუკა იტვირთება…</div> });

type View = "plate" | "map";
const NO_OFFERS: Placement<VenueMatch>[] = [];   // filled from the offers API once partners exist (roadmap v12)
const TBILISI = { lat: 41.6938, lng: 44.8015 };   // Freedom Square — the map's centre before a neighbourhood is chosen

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

export const km = (d: number) => (d < 1 ? `${Math.round(d * 1000)} მ` : `${d.toFixed(1)} კმ`);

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
  const k = useFitScale();
  const [active, setActive] = useState(0);
  const seat = table ? Math.min(active, table.length - 1) : 0;   // the table can shrink under us
  const dish = table ? table[seat].dish : single;
  const [way, setWay] = useState<Way>("go");
  const [view, setView] = useState<View>("plate");
  const [peek, setPeek] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const venues = useNearbyVenues(dish, place, radius, 5);
  const nearArea = place && place.label !== MY_LOCATION ? place.label : null;
  const term = group?.searchTerm ?? dish?.search ?? "";
  const delivery = deliveryLinks({ district: place?.wolt ?? null, surface: "paths" });
  const all = venues.kind === "ready" ? venues.venues : [];
  const organic = view === "map" ? all : all.slice(0, 3);
  // paid placements go through one rule set (lib/offers.ts); none are sold yet, so this is the organic list
  const ranked = mergePlacements(organic, NO_OFFERS, (v) => v.id, () => true);
  const near = ranked.map((r) => r.item);   // list and map show the same venues, same numbers
  const chosen = near.find((v) => v.id === picked) ?? null;
  const mapOn = view === "map" && !!dish && way === "go";

  const onShare = async () => {
    if (!dish) return;
    try { setNote((await share(shareText(dish.name, chosen?.name ?? null), location.origin)) === "copied" ? "ბმული დაკოპირდა" : null); }
    catch (e) { if ((e as Error).name !== "AbortError") setNote("გაზიარება ვერ მოხერხდა"); }
  };

  // the one main action for the chosen way (Figma: "იპოვე რუკაზე" under the venue rows)
  const main = !dish ? null
    : way === "order" ? { href: delivery[0].url, label: `შეუკვეთე ${delivery[0].name}-ზე` }
    : { href: mapsSearchUrl(term, nearArea), label: "იპოვე რუკაზე" };

  return (
    <section className="paths9 sect" id="paths" aria-labelledby="paths-title">
      <div className="paths9__card" style={{ ["--k" as string]: k }}>
        {/* drawn inside the card so the rings share the plate/map centre at every viewport width */}
        <Lines kind="plate" className="lines9--anchored" />
        <div className="paths9__how">
          <h2 id="paths-title" className="title9">სად შეჭამ?</h2>
          {!dish ? (
            <>
              <p className="paths9__hint">ჯერ კერძი აირჩიე.</p>
              <button className="btn9" onClick={onSpin}>აირჩიე კერძი</button>
            </>
          ) : (
            <>
              <div className="seg9" role="radiogroup" aria-label="როგორ">
                <button role="radio" aria-checked={way === "go"} className={way === "go" ? "on" : ""} onClick={() => setWay("go")}>მივალ</button>
                <button role="radio" aria-checked={way === "order"} className={way === "order" ? "on" : ""} onClick={() => setWay("order")}>შევუკვეთავ</button>
              </div>
              {table && (
                <div className="paths9__tablebox">
                  <ul className="paths9__table" role="radiogroup" aria-label="სუფრის კერძები">
                    {table.map((t, i) => (
                      <li key={i}><button role="radio" aria-checked={i === seat} className={i === seat ? "on" : ""} onClick={() => { setActive(i); setPicked(null); }}>
                        {t.dish.name} <span>{t.name}</span>
                      </button></li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="paths9__act">
                <ul className="rows9">
                  {way === "go" && venues.kind === "no-place" && (
                    <li className="rows9__note"><button className="btn9 btn9--light btn9--sm" onClick={onPickPlace}>აირჩიე უბანი</button></li>
                  )}
                  {way === "go" && venues.kind === "loading" && <li className="rows9__note">ვეძებ ახლოს…</li>}
                  {way === "go" && venues.kind === "error" && <li className="rows9__note">ადგილები ვერ ჩაიტვირთა — {venues.message}</li>}
                  {way === "go" && venues.kind === "ready" && near.length === 0 && <li className="rows9__note">{radius} კმ-ში ვერ ვიპოვე — სცადე რუკაზე.</li>}
                  {way === "go" && ranked.map(({ item: v, sponsor }, i) => (
                    <li key={v.id}>{view === "map"
                      ? <div className={v.id === picked ? "row9 row9--pick is-on" : "row9 row9--pick"}>
                          <button className="row9__main" onClick={() => setPicked(v.id === picked ? null : v.id)} aria-expanded={v.id === picked}>
                            <span><b className="row9__n">{i + 1}</b>{v.name}{v.byName && <i className="row9__ok" aria-label="სახელით ემთხვევა"> ✓</i>}{sponsor && <em className="ad9">რეკლამა</em>}</span><span>{km(v.distanceKm)}</span>
                          </button>
                          {v.id === picked && (
                            <div className="row9__more">
                              {v.address && <span>{v.address}</span>}
                              {v.byName && <span className="row9__why">✓ სახელშია</span>}
                              <span className="row9__go">
                                <a href={mapsDirectionsUrl(v)} target="_blank" rel="noreferrer">მარშრუტი ↗</a>
                                {v.website && <a href={v.website} target="_blank" rel="noreferrer">საიტი ↗</a>}
                                <FavButton kind="venue" id={v.id} name={v.name} />
                                {dish && <ReportButton dish={dish.slug} dishName={dish.name} venue={{ id: v.id, name: v.name }} />}
                              </span>
                            </div>
                          )}
                        </div>
                      : <a className="row9" href={mapsDirectionsUrl(v)} target="_blank" rel="noreferrer" onPointerEnter={() => setPeek(true)} onPointerLeave={() => setPeek(false)}><span>{v.name}{v.byName && <i className="row9__ok" aria-label="სახელით ემთხვევა"> ✓</i>}{sponsor && <em className="ad9">რეკლამა</em>}</span><span>{km(v.distanceKm)}</span></a>}</li>
                  ))}
                  {way === "go" && ranked.length > 0 && (
                    <li className="rows9__note rows9__src">ადგილები: Overture Maps</li>
                  )}
                  {way === "order" && delivery.slice(1).map((d) => (
                    <li key={d.id}><a className="row9" href={d.url} target="_blank" rel="noreferrer"><span><i style={{ background: d.dot }} />{d.name}</span><span>↗</span></a></li>
                  ))}
                </ul>
                {group && <p className="paths9__group"><strong>{group.summary}</strong><br />{group.dishes.join(" · ")}</p>}
                <div className="paths9__cta">
                  {main && <a className="btn9" href={main.href} target="_blank" rel="noreferrer">{main.label}</a>}
                  <button className="btn9 btn9--light" onClick={onShare}>გაუზიარე</button>
                </div>
                {note && <p className="paths9__note" role="status">{note}</p>}
              </div>
            </>
          )}
        </div>

        {mapOn ? (
          <figure className="mapbox9">
            <VenueMap center={place?.center ?? TBILISI} radiusKm={radius} venues={near} selected={picked} onSelect={setPicked} />
          </figure>
        ) : (
        /* Figma 211:100: the dish served on a ceramic plate; its name in a coral pill at the rim */
        <figure className={dish ? "dish9" : "dish9 dish9--empty"}>
          <Image className="dish9__rim" src="/fig/plate-rim.webp" alt="" aria-hidden="true" width={1233} height={1252} sizes="(max-width: 760px) 92vw, 493px" />
          <div className="dish9__food">
            {dish && <Image key={dish.slug} className="dish9__photo" src={dishImage(dish.slug).src} alt={dish.name} width={726} height={726} sizes="(max-width: 760px) 70vw, 363px" />}
            <figcaption className="dish9__pill"><h3>{dish ? dish.name : "შენი კერძი"}</h3></figcaption>
          </div>
        </figure>
        )}
        {dish && way === "go" && (
          <div className="seg9 paths9__view" role="radiogroup" aria-label="ხედი">
            <button role="radio" aria-checked={view === "plate"} className={view === "plate" ? "on" : ""} onClick={() => setView("plate")}>თეფში</button>
            <button role="radio" aria-checked={view === "map"} className={view === "map" ? "on" : ""} onClick={() => setView("map")}>რუკა</button>
          </div>
        )}
      </div>
      <div className="paths9__clouds" aria-hidden="true"><Image src="/collage/clouds-soft.webp" alt="" width={1600} height={406} sizes="1023px" /></div>
      <Image className="paths9__courier" src="/collage/courier-scooter.webp" alt="" aria-hidden="true" width={458} height={456} sizes="183px" />
      {dish && <Peek on={peek} src={dishImage(dish.slug).src} />}
    </section>
  );
}
