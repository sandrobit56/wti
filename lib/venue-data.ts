/**
 * File:        lib/venue-data.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-03
 * Version:     v1.0 — one place that loads venues (Overture import + corrections log)
 * Description: Server-only. API routes import VENUES from here instead of the raw
 *              JSON, so every route sees the same corrected data.
 */
import data from "../data/venues.json" with { type: "json" };
import { applyCorrections } from "./corrections.ts";
import type { VenueFile } from "./places.ts";

const file = data as VenueFile;
export const VENUE_FILE: VenueFile = { ...file, venues: applyCorrections(file.venues) };
