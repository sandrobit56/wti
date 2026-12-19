"use client";
/**
 * File:        components/HomeClient.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-18
 * Version:     v1.0 — replaces RandomizerClient (the wheel)
 * Description: Loads the home app in the browser only: picking depends on the current time (meal times)
 *              and on this browser's saved settings, neither of which may be frozen into a prerender.
 *              While it loads, the hero's ground holds the space so nothing jumps.
 */
import dynamic from "next/dynamic";

export const HomeClient = dynamic(() => import("./Home").then((m) => m.Home), {
  ssr: false,
  loading: () => <section className="hf12" aria-busy="true"><div className="hf12__stage" /></section>,
});
