/**
 * File:        lib/cutouts.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-17
 * Version:     v1.0
 * Description: Which picture a dish gets in the hero: a die-cut of a real, licensed photo
 *              (public/cutouts, made from our Commons photos; data/cutouts.json keeps the
 *              credit each licence requires), else the old illustrated sticker until we
 *              shoot our own photo. One place answers it, so the UI never guesses.
 */
import data from "../data/cutouts.json" with { type: "json" };
import { stickerSrc } from "./stickers.ts";

type Row = { src: string; author: string; license: string; source: string; mode: "cut" | "round" };
const ROWS = data as Record<string, Row>;

export type DishImage =
  | { real: true; src: string; author: string; license: string; source: string }
  | { real: false; src: string };

export function dishImage(slug: string): DishImage {
  const r = ROWS[slug];
  return r ? { real: true, src: r.src, author: r.author, license: r.license, source: r.source } : { real: false, src: stickerSrc(slug) };
}
