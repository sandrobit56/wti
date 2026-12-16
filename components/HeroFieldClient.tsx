"use client";
/**
 * File:        components/HeroFieldClient.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-16
 * Version:     0.1 — lab only
 * Description: Loads <HeroField/> in the browser only, like RandomizerClient: matching depends on the
 *              current time (meal times), which must not be frozen into a prerendered page.
 */
import dynamic from "next/dynamic";

export const HeroFieldClient = dynamic(() => import("./HeroField").then((m) => m.HeroField), {
  ssr: false,
  loading: () => <section className="hf12"><div className="hf12__stage" /></section>,
});
