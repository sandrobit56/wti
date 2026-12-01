"use client";
/**
 * File:        components/VenueMap.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-01
 * Version:     v1.1 — round (clip-path circle) to match the plate; own zoom buttons and attribution
 *              line outside the circle, because the circle would clip MapLibre's corner controls
 * Description: The restaurants map in "სად შეჭამ?". MapLibre GL + OpenFreeMap "positron"
 *              (vector OSM tiles: free, no key, no cookies, no tracking). Shows where you are
 *              (neighbourhood centre or your location), the search radius, and the venues that
 *              probably serve the dish as numbered coral pins. A pin and its row in the list are
 *              the same selection. Loaded client-only (next/dynamic, ssr: false) — WebGL.
 */
import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import type { Map as MlMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { LatLng, VenueMatch } from "@/lib/places.ts";

const STYLE = "https://tiles.openfreemap.org/styles/positron";
// copied from the package by scripts/copy-maplibre-worker.mjs (prebuild/predev)
maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

type Props = {
  center: LatLng;
  radiusKm: number;
  venues: VenueMatch[];
  selected: string | null;
  onSelect: (id: string) => void;
};

/** A geodesic-enough circle (64 points) for the radius ring. */
function circle(c: LatLng, km: number): GeoJSON.Feature<GeoJSON.Polygon> {
  const pts: [number, number][] = [];
  const dLat = km / 110.574, dLng = km / (111.32 * Math.cos((c.lat * Math.PI) / 180));
  for (let i = 0; i <= 64; i++) {
    const t = (i / 64) * Math.PI * 2;
    pts.push([c.lng + dLng * Math.cos(t), c.lat + dLat * Math.sin(t)]);
  }
  return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [pts] } };
}

/** MapLibre owns the marker element's `transform` (it positions it), so the rotated teardrop lives inside it. */
function pin(n: number, label: string, onClick: () => void): HTMLDivElement {
  const box = document.createElement("div");
  const el = document.createElement("button");
  el.type = "button";
  el.className = "map9__pin";
  el.setAttribute("aria-label", label);
  const num = document.createElement("span");
  num.textContent = String(n);
  el.append(num);
  el.addEventListener("click", onClick);
  box.append(el);
  return box;
}

export default function VenueMap({ center, radiusKm, venues, selected, onSelect }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const [pins] = useState(() => ({ current: new Map<string, Marker>() }));   // stable box, not a DOM ref
  const pick = useRef(onSelect);
  useEffect(() => { pick.current = onSelect; }, [onSelect]);

  // create once
  useEffect(() => {
    if (!box.current) return;
    const m = new maplibregl.Map({
      container: box.current, style: STYLE, center: [center.lng, center.lat], zoom: 13,
      attributionControl: false,                 // rendered below the circle instead (licence: must stay visible)
      cooperativeGestures: true,                 // page scroll keeps working; ctrl/two fingers to zoom
    });
    map.current = m;
    const owned = pins.current;
    return () => { m.remove(); map.current = null; owned.clear(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the map is created once; the effects below keep it in sync
  }, []);

  // origin + radius ring
  useEffect(() => {
    const m = map.current; if (!m) return;
    const me = document.createElement("div"); me.className = "map9__me"; me.setAttribute("aria-label", "შენ აქ ხარ");
    const marker = new maplibregl.Marker({ element: me }).setLngLat([center.lng, center.lat]).addTo(m);
    const draw = () => {
      const data = circle(center, radiusKm);
      const src = m.getSource("radius") as maplibregl.GeoJSONSource | undefined;
      if (src) { src.setData(data); return; }
      m.addSource("radius", { type: "geojson", data });
      m.addLayer({ id: "radius-fill", type: "fill", source: "radius", paint: { "fill-color": "#f1435e", "fill-opacity": 0.06 } });
      m.addLayer({ id: "radius-line", type: "line", source: "radius", paint: { "line-color": "#f1435e", "line-width": 1.5, "line-dasharray": [2, 2] } });
    };
    if (m.isStyleLoaded()) draw(); else m.once("load", draw);
    return () => { marker.remove(); };
  }, [center, radiusKm]);

  // venue pins + framing
  useEffect(() => {
    const m = map.current; if (!m) return;
    pins.current.forEach((p) => p.remove()); pins.current.clear();
    venues.forEach((v, i) => {
      const el = pin(i + 1, `${i + 1}. ${v.name}`, () => pick.current(v.id));
      pins.current.set(v.id, new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([v.lng, v.lat]).addTo(m));
    });
    const b = new maplibregl.LngLatBounds([center.lng, center.lat], [center.lng, center.lat]);
    venues.forEach((v) => b.extend([v.lng, v.lat]));
    const ring = circle(center, radiusKm).geometry.coordinates[0];
    if (!venues.length) ring.forEach(([x, y]) => b.extend([x, y]));
    m.fitBounds(b, { padding: 90, maxZoom: 15.5, duration: 0 });   // a circle loses its corners: keep pins in the middle
  }, [venues, center, radiusKm, pins]);

  // selection
  useEffect(() => {
    pins.current.forEach((p, id) => p.getElement().firstElementChild?.classList.toggle("is-on", id === selected));
  }, [selected, venues, pins]);

  return (
    <>
      <div ref={box} className="map9" role="region" aria-label="რესტორნების რუკა" />
      <div className="map9__zoom">
        <button type="button" aria-label="გადიდება" onClick={() => map.current?.zoomIn()}>+</button>
        <button type="button" aria-label="დაპატარავება" onClick={() => map.current?.zoomOut()}>−</button>
      </div>
      <p className="map9__credit">
        <a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a> ©{" "}
        <a href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer">OpenMapTiles</a> ·{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
      </p>
    </>
  );
}
