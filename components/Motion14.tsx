"use client";
/**
 * File:        components/Motion14.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-24
 * Version:     v1.1 — the notebook drops in without its waves (.nb12__lift).
 *              v1.0 — the home page's choreography, with GSAP (ScrollTrigger, SplitText) and Lenis.
 * Description: One place owns every scripted movement on the home page, so the components stay plain:
 *   1. Lenis: smooth, inertial scrolling; anchor links (#paths…) glide; sheets and dialogs scroll natively.
 *   2. Opening scene: the plate opens, the twelve dishes burst out of it round the ring, the badge spins
 *      in, the filters rise.
 *   3. Headings arrive letter by letter (SplitText, masked); the footer's big name rises with the scroll
 *      (whole, not split: it is gradient text).
 *   4. Each frame after the first rises like a card (desktop); clouds, Hermes and the courier get depth.
 *
 *   Rules: nothing is hidden before this runs (every tween is a `from`, so if the script never loads the
 *   page is simply still); reduced motion loads none of it; everything is reverted on unmount.
 *   GSAP and Lenis are loaded on demand, after the page is interactive.
 */
import { useEffect } from "react";
import { setSmoothScroller } from "@/lib/scroller.ts";

export function Motion14() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let alive = true;
    let teardown = () => {};

    (async () => {
      const [{ gsap }, { ScrollTrigger }, { SplitText }, { default: Lenis }] = await Promise.all([
        import("gsap"), import("gsap/ScrollTrigger"), import("gsap/SplitText"), import("lenis"),
      ]);
      if (!alive) return;
      gsap.registerPlugin(ScrollTrigger, SplitText);
      const root = document.documentElement;
      root.classList.add("gsap14");   // CSS hands the elements below over (see v14.css "v14.4")

      // ── 1. smooth scroll, driven by GSAP's clock so ScrollTrigger and Lenis never disagree
      const lenis = new Lenis({
        lerp: 0.09,
        anchors: { offset: 0, duration: 1.2 },
        prevent: (node) => !!node.closest("dialog, .bsheet, .modal, [data-lenis-prevent]"),
      });
      lenis.on("scroll", ScrollTrigger.update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      setSmoothScroller(lenis);

      const splits: InstanceType<typeof SplitText>[] = [];
      const ctx = gsap.context(() => {
        // ── 2. opening scene
        const plate = document.querySelector<HTMLElement>(".hf12__plate");
        const intro = gsap.timeline({ defaults: { ease: "expo.out" } });
        intro.from(".header9", { y: -24, opacity: 0, duration: 0.8 }, 0);
        if (plate) {
          intro.from(plate, { scale: 0.82, opacity: 0, duration: 1.1 }, 0.05);
          const p = plate.getBoundingClientRect();
          const cx = p.left + p.width / 2, cy = p.top + p.height / 2;
          // each dish starts at the plate's centre and flies out to its seat
          gsap.utils.toArray<HTMLElement>(".hf12__dish.is-on img").forEach((img, i) => {
            const r = img.getBoundingClientRect();
            intro.from(img, { x: cx - (r.left + r.width / 2), y: cy - (r.top + r.height / 2), scale: 0.3, opacity: 0, duration: 1.1, clearProps: "transform,opacity" }, 0.25 + i * 0.045);
          });
        }
        intro.from(".hf12__hub14", { scale: 0, rotate: -160, duration: 1.2, ease: "back.out(1.6)", clearProps: "transform" }, 0.35);
        intro.from(".hf12__chips14 .hf12__chip", { y: 18, opacity: 0, duration: 0.7, stagger: 0.035, clearProps: "transform,opacity" }, 0.6);
        intro.from(".hf12__hermes", { yPercent: 18, opacity: 0, duration: 1.6 }, 0.3);
        intro.from(".hf12__clouds", { yPercent: 25, opacity: 0, duration: 1.8, stagger: 0.15 }, 0.2);

        // ── 3. headings, letter by letter (static text only: React never rewrites these nodes)
        for (const sel of ["#paths h2.title9", ".join9__q > span"]) {
          const el = document.querySelector<HTMLElement>(sel);
          if (!el) continue;
          const s = SplitText.create(el, { type: "words,chars", mask: "words" });
          splits.push(s);
          gsap.from(s.chars, { yPercent: 110, duration: 0.9, ease: "expo.out", stagger: 0.025,
            scrollTrigger: { trigger: el, start: "top 85%", once: true } });
        }
        // the persona title changes with your result, so it moves as one line
        gsap.from(".parade14__title", { y: 40, opacity: 0, duration: 1, ease: "expo.out",
          scrollTrigger: { trigger: ".parade14", start: "top 75%", once: true } });

        // the footer's name is gradient text (background-clip), which splitting would break: it rises whole
        gsap.from(".foot14__word", { yPercent: 55, scaleY: 1.25, transformOrigin: "50% 100%", ease: "none",
          scrollTrigger: { trigger: ".foot14", start: "top bottom", end: "bottom bottom", scrub: 0.6 } });

        // section 2: the plate turns in, the places line up
        gsap.from(".dish9", { rotate: -18, scale: 0.9, opacity: 0, duration: 1.2, ease: "expo.out", clearProps: "transform,opacity",
          scrollTrigger: { trigger: "#paths", start: "top 70%", once: true } });
        ScrollTrigger.create({ trigger: "#paths", start: "top 70%", once: true,
          onEnter: () => gsap.from(".idx14__row", { x: -24, opacity: 0, duration: 0.7, ease: "expo.out", stagger: 0.07, clearProps: "transform,opacity" }) });
        // the closed notebook drops onto the table
        gsap.from(".nb12__lift", { y: 120, rotate: 10, opacity: 0, duration: 1.3, ease: "expo.out", clearProps: "transform,opacity",   // the wrapper, not the book: the book keeps its CSS tilt and transition
          scrollTrigger: { trigger: "#join", start: "top 70%", once: true } });

        // ── 4. frames rise like cards, pieces get depth (desktop: frames are edge to edge there)
        const mm = gsap.matchMedia();
        mm.add("(min-width: 761px)", () => {
          gsap.utils.toArray<HTMLElement>("main > div:not(:first-child)").forEach((frame) => {
            gsap.fromTo(frame, { clipPath: "inset(7% 5% 0% 5% round 40px)", y: 80 },
              { clipPath: "inset(0% 0% 0% 0% round 22px)", y: 0, ease: "none",
                scrollTrigger: { trigger: frame, start: "top bottom", end: "top 35%", scrub: 0.5 } });
          });
          gsap.to(".hf12__hermes", { y: -120, ease: "none", scrollTrigger: { trigger: ".hf12", start: "top top", end: "bottom top", scrub: true } });
          gsap.to(".hf12__clouds--l", { x: 80, ease: "none", scrollTrigger: { trigger: ".hf12", start: "top top", end: "bottom top", scrub: true } });
          gsap.fromTo(".paths9__courier", { x: -160, y: 40 }, { x: 60, y: -30, ease: "none", scrollTrigger: { trigger: "#paths", start: "top bottom", end: "bottom top", scrub: true } });
          gsap.fromTo(".paths9__clouds", { y: 60 }, { y: -60, ease: "none", scrollTrigger: { trigger: "#paths", start: "top bottom", end: "bottom top", scrub: true } });
        });
      });

      teardown = () => {
        ctx.revert();
        splits.forEach((s) => s.revert());
        gsap.ticker.remove(tick);
        setSmoothScroller(null);
        lenis.destroy();
        root.classList.remove("gsap14");
      };
    })();

    return () => { alive = false; teardown(); };
  }, []);

  return null;
}
