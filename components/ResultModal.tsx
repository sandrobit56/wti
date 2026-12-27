/**
 * File:        components/ResultModal.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-27
 * Version:     2026-12-27: speaks English under /en (components/Lang.tsx). v13 polish (2026-12-19): two buttons (primary + secondary); 'არ მიყვარს' is an icon by the title; no text links. v3.5 — v12 (Figma 359:1150): name + "შეინახე" share one row, the "დღეს ჭამ" eyebrow is gone; v3.4 — Credit exported; v3.3 — "რამე არასწორია?" report link under versions; was v3.2 — price labelled "სავარაუდოდ"; diet only claimed when every version meets it + confirm-on-site note; was: no emoji in version meta; v3.1 — actions pinned in the Sheet footer; 3 versions; hint lines removed;
 *              v3.0 — shared Sheet: bottom sheet with drag-to-close on mobile, card-draw on desktop;
 *              v2.1 — live Google map + on-tap Google Places nearby;
 *              v2.0 — 4–5 real versions of the dish (photo + credit, description,
 *              price, per-version Maps / delivery search); "სხვა ვერსიები" reshuffles
 * Description: Pops up the moment the wheel lands: the dish, where to taste it
 *              nearby, delivery apps, and the two next actions (spin again /
 *              not today). Closes with ×, Esc, or a click on the backdrop.
 *              Shell = components/Sheet.tsx (native dialog underneath).
 */
"use client";

import { FavButton } from "./account/FavButton";
import { deliveryLinks } from "@/lib/integrations/delivery.ts";
import Image from "next/image";
import { useState } from "react";
import { priceBand, type Dish } from "@/lib/catalog.ts";
import { dietOf, type Variant } from "@/lib/variants.ts";
import { typePhoto, variantPhoto, UNSPLASH_HOME, type Photo } from "@/lib/photos.ts";
import { mapsDirectionsUrl, mapsSearchUrl, type RadiusKm } from "@/lib/places.ts";
import { MY_LOCATION, type Place } from "./FilterPanel";
import { km, useNearbyVenues } from "./Paths";
import { GoogleNearby } from "./GoogleNearby";
import { Sheet } from "./Sheet";
import { useT } from "./Lang";
import { ReportButton } from "./ReportButton";

type Props = {
  dish: Dish;
  place: Place | null;
  radius: RadiusKm;
  onClose: () => void;
  onAgain: () => void;
  onNotToday: () => void;
  onNever: () => void;
  onPickPlace: () => void;
  why: string[];
  pickVersions: (n: number) => Variant[];
};

const VERSIONS = 3; // fewer, so the popup reads at a glance (user testing)

/**
 * Photo credit.
 * - Wikimedia (CC BY / BY-SA): attribution must stay reachable → small ⓘ, opened on tap.
 * - Unsplash: the API guidelines require the photographer + Unsplash to be credited
 *   with links wherever the photo is shown → always-visible, tiny chip.
 */
export function Credit({ p }: { p: Photo }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  if (p.kind === "unsplash") {
    return (
      <span className="credit-chip">
        <a href={p.authorUrl} target="_blank" rel="noreferrer">{p.author}</a> / <a href={UNSPLASH_HOME} target="_blank" rel="noreferrer">Unsplash</a>
      </span>
    );
  }
  return (
    <span className="credit-wrap">
      <button type="button" className="credit-btn" aria-expanded={open} aria-label={t("ფოტოს ავტორი და ლიცენზია")} onClick={() => setOpen((o) => !o)}>i</button>
      {open && (
        <a className="credit-pop" href={p.source} target="_blank" rel="noreferrer">
          {t("ფოტო:")} {p.author} · {p.license} ↗
        </a>
      )}
    </span>
  );
}

/** Type-level diet text: a claim only when EVERY version meets it (see dietOf). */
/** a dictionary key, or null when there is nothing to say */
function dietLabel(dish: Dish): string | null {
  const d = dietOf(dish.slug);
  if (d.vegan === "all") return "ვეგანური";
  if (d.vegetarian === "all") return "ვეგეტარიანული";
  if (d.vegetarian === "some") return "აქვს ვეგეტარიანული ვერსიაც";
  return null;
}

export function ResultModal({ dish, place, radius, onClose, onAgain, onNotToday, onNever, onPickPlace, why, pickVersions }: Props) {
  const { t, variant } = useT();
  const name = t(dish.name), diet = dietLabel(dish);
  const [versions, setVersions] = useState(() => pickVersions(VERSIONS));
  const hero = typePhoto(dish.slug);
  const venues = useNearbyVenues(dish, place, radius);
  const area = place && place.label !== MY_LOCATION ? t(place.label) : t("თბილისი");
  const nearArea = place && place.label !== MY_LOCATION ? place.label : null;
  const delivery = deliveryLinks({ district: place?.wolt ?? null, surface: "result" });

  return (
    <Sheet
      labelledBy="modal-title"
      onClose={onClose}
      footer={
        <div className="modal__actions">
          <button className="pill pill--dark" onClick={onAgain}>{t("↻ ხელახლა")}</button>
          <button className="pill pill--outline" onClick={onNotToday}>{t("დღეს არა")}</button>
        </div>
      }
    >

        <header className={hero ? "modal__hero modal__hero--photo" : "modal__hero"}>
          {hero ? (
            <figure className="modal__photo">
              {/* plain <img>: Commons files are local 640px; Unsplash must be hotlinked (API guideline) */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={hero.src} alt={name} loading="eager" />
              <figcaption><Credit p={hero} /></figcaption>
            </figure>
          ) : (
            <Image src={`/icons/${dish.icon}.svg`} alt="" width={88} height={88} />
          )}
          {/* Figma 359:1231: the name on the left, "შეინახე" on the right of the same row */}
          <div className="modal__titlerow">
            <h2 id="modal-title" className="modal__name">{name}</h2>
            <FavButton kind="dish" id={dish.slug} name={name} />
            <button className="icon9" onClick={onNever} aria-label={t("„{name}“ არ მიყვარს", { name })} title={t("არ მიყვარს")}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 4l16 16M7 7a7 7 0 0 0 10 10M9.5 4.5A7 7 0 0 1 19.5 14.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
          </div>
          <p className="modal__meta">
            {t("სავარაუდოდ")} {dish.priceGel[0]}–{dish.priceGel[1]} ₾ · {"₾".repeat(priceBand(dish))} · {t(dish.cuisine)}
            {dish.spicy ? ` · ${t("ცხარე")}` : ""}{diet ? ` · ${t(diet)}` : ""}
          </p>
          {why.length > 0 && (
            <ul className="why" aria-label={t("რატომ ეს კერძი")}>
              {why.map((w) => <li key={w}>{w}</li>)}
            </ul>
          )}
        </header>

        <section className="modal__section">
          <h3>
            <span className="dot dot--pink" />{t("ვერსიები")}
            {versions.length > 1 && (
              <button className="icon9 modal__reshuffle" aria-label={t("სხვა ვერსიები")} title={t("სხვა ვერსიები")} onClick={() => setVersions(pickVersions(VERSIONS))}>↻</button>
            )}
          </h3>
          {versions.length === 0 && <p className="modal__hint">{t("შენს ფილტრებს ვერსია არ ერგება.")}</p>}
          {versions.some((v) => v.vegetarian) && (
            <p className="modal__hint">{t("ვეგეტარიანული/ვეგანური ნიშანი ჩვეულ რეცეპტს ეხება — ცომში კარაქი, მაწონი ან ქონი შეიძლება იყოს, ადგილზე დააზუსტე.")}</p>
          )}
          <ul className="versions">
            {versions.map((v) => {
              const p = variantPhoto(v);
              const [vName, vDesc] = variant(v);
              return (
                <li key={v.slug} className="version">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p ? <img className="version__img" src={p.src} alt="" loading="lazy" /> : <span className="version__icon"><Image src={`/icons/${dish.icon}.svg`} alt="" width={40} height={40} /></span>}
                  {p?.kind === "commons" && <Credit p={p} />}
                  <div className="version__body">
                    <strong>{vName}</strong>
                    <span className="version__desc">{vDesc}</span>
                    <span className="version__meta">
                      ≈ {v.priceGel[0]}–{v.priceGel[1]} ₾
                      {v.spicy === 2 ? ` · ${t("ძალიან ცხარე")}` : v.spicy ? ` · ${t("ცხარე")}` : ""}
                      {v.vegan ? ` · ${t("ვეგანური")}` : v.vegetarian ? ` · ${t("ვეგეტარიანული")}` : ""}
                      {v.healthy ? ` · ${t("ჯანსაღი")}` : ""}
                    </span>
                    {p?.kind === "unsplash" && <span className="version__credit">{t("ფოტო:")} <Credit p={p} /></span>}
                  </div>
                  <a className="version__go" href={mapsSearchUrl(v.name, nearArea)} target="_blank" rel="noreferrer" aria-label={t("{name} Google Maps-ზე", { name: vName })}>↗</a>
                </li>
              );
            })}
          </ul>
          <p className="report9__row"><ReportButton dish={dish.slug} dishName={name} /></p>
        </section>

        <section className="modal__section">
          <h3><span className="dot dot--green" />{t("გასინჯე ახლოს")}{place ? <span className="modal__where"> · {area}, {t("{r} კმ", { r: radius })}</span> : null}</h3>
          {venues.kind === "no-place" && (
            <div className="row-card row-card--empty">
              <span>{t("აირჩიე უბანი ან ჩართე ლოკაცია — გაჩვენებ, სად არის ახლოს.")}</span>
              <button className="btn9 btn9--light btn9--sm" onClick={onPickPlace}>{t("აირჩიე უბანი")}</button>
            </div>
          )}
          {venues.kind === "loading" && <div className="row-card row-card--empty"><span>{t("ვეძებ…")}</span></div>}
          {venues.kind === "error" && <div className="row-card row-card--empty"><span>{t("ადგილები ვერ ჩაიტვირთა — {why}", { why: t(venues.message) })}</span></div>}
          {venues.kind === "ready" && venues.venues.length === 0 && (
            <div className="row-card row-card--empty"><span>{t("ამ რადიუსში ვერ ვიპოვე — გაზარდე რადიუსი ან მოძებნე Google Maps-ზე.")}</span></div>
          )}
          {venues.kind === "ready" && venues.venues.slice(0, 4).map((v) => (
            <a key={v.id} className="row-card" href={mapsDirectionsUrl(v)} target="_blank" rel="noreferrer">
              <span className="row-card__main">
                <strong>{v.name}</strong>
                <span className={v.byName ? "tag tag--green" : "tag"}>{v.byName ? t("სახელით ემთხვევა") : t("სავარაუდოდ")}</span>
              </span>
              <span className="row-card__side">{km(v.distanceKm, t)} ↗</span>
            </a>
          ))}
          <GoogleNearby term={dish.search} category={dish.category} cuisine={dish.cuisine} area={nearArea} place={place} radius={radius} />
          <a className="modal__maps" href={mapsSearchUrl(dish.search, nearArea)} target="_blank" rel="noreferrer">
            {t("ყველა „{name}“ Google Maps-ზე ↗", { name })}
          </a>
        </section>

        <section className="modal__section">
          <h3><span className="dot dot--orange" />{t("გამოიძახე სახლში")}</h3>
          <div className="modal__delivery">
            {delivery.map((d) => (
              <a key={d.id} className="delivery" href={d.url} target="_blank" rel="noreferrer">
                <i style={{ background: d.dot }} />
                <strong>{d.name}</strong>
                <span>↗</span>
              </a>
            ))}
          </div>
        </section>
    </Sheet>
  );
}
