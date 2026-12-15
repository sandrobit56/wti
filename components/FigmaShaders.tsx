"use client";
/**
 * File:        components/FigmaShaders.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-15
 * Version:     v1.5 — WebGPU counts only with a real adapter (requestAdapter), so fallbacks show where
 *              the shader cannot draw. v1.4 — FigmaFill9 marks data-gpu="on|off" so CSS can show a still fallback without WebGPU.
 *              v1.3 — v12 (Sandro's frame 334:1685): persona sky with the new cloud params (personaSky12),
 *              the coral badges' soft white ring (badgeRing, "Concentric patterns" at 20%) and the footer's
 *              rings (footerRings). Parameters copied verbatim from get_design_context.
 *              v1.2 — Sandro's frame 277:2: "Light rays" ShaderEffect behind the wheel (HeroRays) and the
 *              persona sky ("Clouds" ShaderFill, 20%). Both are pure-GPU (no DOM children), so they need
 *              WebGPU only, not HTML-in-Canvas.
 *              v1.1 — no-WebGPU fallback: <html class="no-webgpu"> swaps in the same frames
 *              baked from Figma (public/fig/*.webp), so Safari/Firefox see the identical look
 * Description: The three shader fills Sandro authored in Figma (file WTI, frame "Desktop 1440 · v8"),
 *              run with Figma's own runtime (@figma/expressive-components). The shader modules in
 *              lib/custom-effects/ are exported from Figma verbatim — do not edit them by hand.
 *              WebGPU only. Without it we never mount the shader; app/v8.css then paints the
 *              Figma-rendered still of the same layer instead.
 */
import { useSyncExternalStore } from "react";
import { ShaderEffect, ShaderFill, type Shader } from "@figma/expressive-components";
import * as clouds from "@/lib/custom-effects/CodeComponentId_d56ec91cd4391861fc67e6ba0236e8768d38a728_8340";
import * as water from "@/lib/custom-effects/CodeComponentId_40f03f78407c1c973fc891fbca9ff3d0387485e6_8370";
import * as paper from "@/lib/custom-effects/CodeComponentId_958fe881d756f1ed00b026088be0edf83e0d6a97_8347";
import * as rays from "@/lib/custom-effects/CodeComponentId_ef36259fe6234eefc467a13193e7fb6ffc6f04e7_8354";
import * as rings from "@/lib/custom-effects/CodeComponentId_c2b302fbdfce8a1ec92a5a80b10a5916ab506ed7_8343";

/** hero sky: "Clouds" shader at 20% under a 66% pink veil (Figma node 174:189) */
const HERO_CLOUDS: Shader = {
  setup: clouds.setup, render: clouds.render, manifest: clouds.manifest,
  params: {
    warpScale: 100, globalTransform: { x: 57.93902587890625, y: 23.247760772705078, radius: 60, angle: 0 },
    coverage: 0, warpAmount: 100, globalDetail: 0,
    cloudColor: { r: 0.9290000200271606, g: 0.9729999899864197, b: 1, a: 1 }, stretch: 0, shadingVariation: 100, density: 0,
    cloudShadowColor: { r: 0.2669999897480011, g: 0.5180000066757202, b: 0.800000011920929, a: 1 }, brightness: 5,
    skyColor: { stops: [
      { position: 0, color: { r: 0, g: 0.16099999845027924, b: 0.47099998593330383, a: 1 } },
      { position: 1, color: { r: 0.32899999618530273, g: 0.5879999995231628, b: 0.7960000038146973, a: 1 } },
    ] },
    evolution: 0,
  },
};
/** section 2 lower half: "Water caustic" at 20% (Figma node 172:243) */
const SECTION2_WATER: Shader = {
  setup: water.setup, render: water.render, manifest: water.manifest,
  params: { center: { x: 50, y: 50 }, scale: 1, playhead: 100, highlightColor: { r: 1, g: 0.9803921580314636, b: 0.9490196108818054, a: 1 }, waterColor: { r: 0.9725490212440491, g: 0.7058823704719543, b: 0.7529411911964417, a: 1 }, intensity: 0.5 },
};
/** persona section: paper pattern at 20% over mustard (Figma node 175:110) */
const PERSONA_PAPER: Shader = {
  setup: paper.setup, render: paper.render, manifest: paper.manifest,
  params: { layerScale: 100, layerFlow: 100, cycles: 20, layerGain: 100, layerBlend: 0, transform: { x: 50, y: 50, radius: 100, angle: -9.733396530151367 }, sharpness: 91, tileSizeX: 0, turbulence: 200, tileSizeY: 100, layers: 1, noiseType: 1, saturation: 0, phase: 100 },
};

/** Figma 211:14 — the wheel plate: wine water with a dark-red caustic (static, playhead 100). */
const PLATE_CAUSTIC: Shader = {
  setup: water.setup, render: water.render, manifest: water.manifest,
  params: { center: { x: 50, y: 50 }, scale: 4.799999713897705, playhead: 100, highlightColor: { r: 0.658823549747467, g: 0.14509804546833038, b: 0.23137255012989044, a: 1 }, waterColor: { r: 0.23137255012989044, g: 0.05098039284348488, b: 0.0941176488995552, a: 1 }, intensity: 0.3700000047683716 },
};
/** Figma 299:594 — persona sky: "Clouds" at 20% over the blush section (static: isAnimated false). */
const PERSONA_SKY: Shader = {
  setup: clouds.setup, render: clouds.render, manifest: clouds.manifest,
  params: {
    warpScale: 0, globalTransform: { x: 50, y: 50, radius: 60, angle: 0 }, coverage: 50, warpAmount: 0, globalDetail: 50,
    cloudColor: { r: 0.9290000200271606, g: 0.9729999899864197, b: 1, a: 1 }, stretch: 0, shadingVariation: 50, density: 50,
    cloudShadowColor: { r: 0.2669999897480011, g: 0.5180000066757202, b: 0.800000011920929, a: 1 }, brightness: 70,
    skyColor: { stops: [
      { position: 0, color: { r: 0.9450980424880981, g: 0.26274511218070984, b: 0.3686274588108063, a: 1 } },
      { position: 0.6346153616905212, color: { r: 0.9921568632125854, g: 0.8901960849761963, b: 0.9058823585510254, a: 1 } },
      { position: 1, color: { r: 1, g: 0.9803921580314636, b: 0.9490196108818054, a: 1 } },
    ] },
    evolution: 0,
  },
};
/** v12 Figma 334:1739 — persona stage: "Clouds", pink on cream. */
const PERSONA_SKY12: Shader = {
  setup: clouds.setup, render: clouds.render, manifest: clouds.manifest,
  params: {
    warpScale: 0, globalTransform: { x: 50, y: 50, radius: 50.3724250793457, angle: 26.010944366455078 }, coverage: 0, warpAmount: 0, globalDetail: 58,
    cloudColor: { r: 0.9895245432853699, g: 0.8986590504646301, b: 0.907751202583313, a: 1 }, stretch: 0, shadingVariation: 100, density: 23,
    cloudShadowColor: { r: 1, g: 0.527982234954834, b: 0.7264443635940552, a: 1 }, brightness: 42,
    skyColor: { stops: [
      { position: 0, color: { r: 1, g: 0.8752400875091553, b: 0.8696627020835876, a: 1 } },
      { position: 0.5288461446762085, color: { r: 1, g: 0.9803921580314636, b: 0.9490196108818054, a: 1 } },
    ] },
    evolution: 0,
  },
};
/** v12 Figma 356:2893 — one soft white ring on the coral badges (shown at 20% via CSS opacity). */
const BADGE_RING: Shader = {
  setup: rings.setup, render: rings.render, manifest: rings.manifest,
  params: { falloff: 2.299999952316284, inverseFalloff: false, ringCount: 1, offset: 0.44999998807907104, shape: 1, transform: { x: 50, y: 50, radius: 249.86138916015625, angle: 19.250383377075195 }, color: { r: 1, g: 1, b: 1, a: 1 } },
};
/** v12 Figma 334:1771 — the footer's fine white rings over its cream→blush gradient. */
const FOOTER_RINGS: Shader = {
  setup: rings.setup, render: rings.render, manifest: rings.manifest,
  params: { falloff: 5, inverseFalloff: false, ringCount: 30, offset: 1, shape: 1, transform: { x: 25.346874237060547, y: 81.25149536132812, radius: 250, angle: 60.06239700317383 }, color: { r: 1, g: 1, b: 1, a: 1 } },
};
const SHADERS = { heroClouds: HERO_CLOUDS, section2Water: SECTION2_WATER, personaPaper: PERSONA_PAPER, plateCaustic: PLATE_CAUSTIC, personaSky: PERSONA_SKY,
  personaSky12: PERSONA_SKY12, badgeRing: BADGE_RING, footerRings: FOOTER_RINGS } as const;

/** Figma 289:580 "agel effect" — animated light rays fanning out from behind the wheel. */
const HERO_RAYS: Shader[] = [{
  setup: rays.setup, render: rays.render, manifest: rays.manifest,
  params: {
    speed: 1, lightSource: { x: 52.40476608276367, y: 51.163917541503906, radius: 25.67719841003418, angle: 78.29765319824219 },
    inputMode: 0, intensity: 0.6100000143051147, threshold: 1, beamSoftness: 0.41999998688697815,
    color1: { r: 1, g: 0.287353515625, b: 0.4091552197933197, a: 1 }, colorBlend: 1, spread: 0.32999998331069946, glow: 1,
    color2: { r: 1, g: 0.8901960849761963, b: 0.9098039269447327, a: 1 }, density: 1,
  },
}];

/** false on the server and in browsers without WebGPU */
/**
 * WebGPU is usable only when an adapter comes back: `navigator.gpu` alone is not enough (headless
 * Chromium and GPU-blocklisted devices have the object but no adapter, and the shader then draws
 * nothing). One probe per page; every shader subscribes to its answer.
 */
type GpuNavigator = Navigator & { gpu?: { requestAdapter(): Promise<unknown> } };
let gpuOk: boolean | null = null;
let probing = false;
const gpuSubs = new Set<() => void>();
function probeGpu() {
  if (gpuOk !== null || probing) return;
  const gpu = (navigator as GpuNavigator).gpu;
  const settle = (ok: boolean) => { gpuOk = ok; document.documentElement.classList.toggle("no-webgpu", !ok); gpuSubs.forEach((f) => f()); };
  if (!gpu) { settle(false); return; }
  probing = true;
  gpu.requestAdapter().then((a) => settle(!!a), () => settle(false));
}
function subscribeGpu(cb: () => void) { gpuSubs.add(cb); probeGpu(); return () => { gpuSubs.delete(cb); }; }
function useWebGPU(): boolean {
  return useSyncExternalStore(subscribeGpu, () => gpuOk === true, () => false);
}

export function FigmaFill({ name, className }: { name: keyof typeof SHADERS; className: string }) {
  const gpu = useWebGPU();
  return <div className={`fx ${className}`} aria-hidden="true">{gpu && <ShaderFill className="fx__canvas" shader={SHADERS[name]} />}</div>;
}

/**
 * The rays layer. In Figma the effect sits on an empty 1451×971 layer, so it gets no DOM children here:
 * the runtime then feeds the shader an empty input texture and only WebGPU is required.
 * Without WebGPU nothing mounts and app/v9.css keeps the baked still (/fig/hero-rays.webp).
 */
export function HeroRays() {
  const gpu = useWebGPU();
  return <div className="fx9 hero9__rays" data-gpu={gpu ? "on" : "off"} aria-hidden="true">{gpu && <ShaderEffect className="fx9__canvas" shaders={HERO_RAYS} />}</div>;
}

/** Same as FigmaFill but with its own class names, so the old ".hero .fx / .chapter--plain .fx" hiding rules don't reach it. */
export function FigmaFill9({ name, className }: { name: keyof typeof SHADERS; className: string }) {
  const gpu = useWebGPU();
  // data-gpu lets CSS draw a still fallback only where the shader cannot run (no WebGPU)
  return <div className={`fx9 ${className}`} data-gpu={gpu ? "on" : "off"} aria-hidden="true">{gpu && <ShaderFill className="fx9__canvas" shader={SHADERS[name]} />}</div>;
}
