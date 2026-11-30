/**
 * File:        scripts/copy-maplibre-worker.mjs
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-01
 * Version:     v1.0
 * Description: MapLibre 6 renders tiles in a module Web Worker that it loads from a URL next to its
 *              own bundle. Next's bundler doesn't emit that file, so we copy it into public/ before
 *              dev/build (always from the installed package → it can never drift from the library).
 */
import { copyFileSync, mkdirSync } from "node:fs";

const from = "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs";
mkdirSync("public/maplibre", { recursive: true });
copyFileSync(from, "public/maplibre/maplibre-gl-worker.mjs");   // throws (fails the build) if the package is missing
console.log("maplibre worker → public/maplibre/");
