/**
 * File:        components/SiteNav.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Jarmelishvili
 * Date:        2026-12-27
 * Version:     2026-12-27: language switch; speaks English under /en (components/Lang.tsx). v2.8 — the lit link's position feeds the sliding pill (v14.css).
 *              v2.7 — the first link and tab read „აირჩიე" (the hero is no longer a wheel).
 *              v2.6 — v12 (Figma 349:2473 / 358:830): game removed (4 links, 4 tabs); the coral profile block
 *              is in the header on phones too, so the tab bar drops its "პროფილი" tab. v2.5 — every section reachable: header and tabs list all five (+ critics), the lit
 *              item is exactly the section on screen. v2.4 — one navigation on every page (page="account" | "privacy" links back to /#…);
 *              nav and tabs follow the page order (ტესტი before თამაში). v2.3 — the profile icon (desktop) and the "პროფილი" tab (phone) open /account (v12a).
 *              v2.2 — Figma 277:2: profile icon at the pill's right end (accounts come in v12a, so it is
 *              a disabled "მალე" button for now); scroll-spy follows the new order (persona before game).
 *              v2.1 — Figma 211:8: tab attached to the top edge, coral active pill, 3 links;
 *              v2.0 — Figma 191:615: one centred floating pill (logo + 4 links); blog and
 *              profile placeholders removed from the header (the tab bar keeps profile).
 *              v1.4 — polished logo (bolder arc lettering, brand colours);
 *              v1.3 — header tone follows the section under it (data-on), "join" in scroll-spy;
 *              v1.2 — "თამაში" link; scroll-spy sections in page order (fixes "ადგილები"
 *              staying lit further down the page)
 *              v1.1 — one consistent link style (was: measured sliding pill)
 * Description: Header (desktop) + tab bar (mobile), made "alive":
 *   - scroll-spy: the section on screen is highlighted
 *   - every link (left and right) shares one hover/active style: a pill grows in
 *     behind the text — no measuring, no layout shift
 *   - header compacts with a soft shadow once you scroll
 *   - mascot logo wiggles on hover; tab icons bounce when they become active
 */
"use client";

import { useT } from "./Lang";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState, type ReactNode, useRef, useLayoutEffect } from "react";

type SectionId = "wheel" | "paths" | "persona" | "join";
/** Figma 211:8 header: logo + these three, in a tab hanging from the top edge. */
const NAV: { id: SectionId; label: string }[] = [
  { id: "wheel", label: "აირჩიე" },
  { id: "paths", label: "ადგილები" },
  { id: "persona", label: "ტესტი" },
  { id: "join", label: "კრიტიკოსი" },
];

/** Page order — the last section whose top passed the line wins. */
const SECTIONS: SectionId[] = ["wheel", "paths", "persona", "join"];

/**
 * Which section is under the 45% line of the screen. Scroll-based on purpose: the
 * sections are rendered client-side after the header mounts, so an observer set up
 * on mount would find nothing.
 */
export function useActiveSection(): SectionId {
  const [active, setActive] = useState<SectionId>("wheel");
  useEffect(() => {
    let raf = 0;
    const check = () => {
      const line = window.innerHeight * 0.45;
      let cur: SectionId = "wheel";
      for (const id of SECTIONS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) cur = id;
      }
      setActive(cur);
    };
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(check); };
    check();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    const t = window.setTimeout(check, 800); // after the client-only sections have mounted
    return () => { cancelAnimationFrame(raf); clearTimeout(t); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, []);
  return active;
}

function useScrolled(): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return scrolled;
}

/**
 * page: on /account and /privacy the same pill is used; anchors point back to "/#…" and
 * nothing is lit except the profile icon on /account. One navigation, every page.
 */
export function SiteHeader({ page }: { page?: "account" | "privacy" } = {}) {
  const { lang, t, href, logo } = useT();
  const active = useActiveSection();
  const scrolled = useScrolled();
  const base = page ? href("/") : "";

  // every section has its own link, so the lit one is exactly the section on screen
  const lit: SectionId | null = page ? null : active;
  // the same place on the other language's page
  const path = page === "privacy" ? "/privacy" : "/";
  const other = (lang === "ka" ? (path === "/" ? "/en" : `/en${path}`) : path) + (!page && active !== "wheel" ? `#${active}` : "");
  // the sliding pill (v14.css) sits under the lit link: measure it after every change of section or size
  const navRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const place = () => {
      const a = nav.querySelector<HTMLAnchorElement>("a.on");
      nav.style.setProperty("--pill-x", a ? `${a.offsetLeft}px` : "0px");
      nav.style.setProperty("--pill-w", a ? `${a.offsetWidth}px` : "0px");
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [lit]);
  return (
    <header className={scrolled || page ? "header9 header9--scrolled" : "header9"} data-on={page ?? active}>
      <div className="scroll9" aria-hidden="true" />
      <div className="header9__pill">
        <a href={`${base}#wheel`} className="header9__logo" aria-label={t("რა ვჭამოთ? — მთავარი")}>
          <Image src={logo} alt={t("რა ვჭამოთ?")} width={52} height={47} priority />
        </a>
        <nav ref={navRef} className="header9__nav only-desktop" aria-label={t("მთავარი")}>
          {NAV.map((l) => (
            <a key={l.id} href={`${base}#${l.id}`} className={lit === l.id ? "on" : undefined} aria-current={lit === l.id ? "true" : undefined}>{t(l.label)}</a>
          ))}
        </nav>
        {/* a full page load on purpose: <html lang> and the intro flag are set before the first paint.
            The account pages are Georgian only, so there is nothing to switch to there. */}
        {page !== "account" && (
          <a href={other} className="header14__lang" lang={lang === "ka" ? "en" : "ka"} hrefLang={lang === "ka" ? "en" : "ka"} aria-label={lang === "ka" ? "English version" : "ქართული ვერსია"}>{lang === "ka" ? "EN" : "ქარ"}</a>
        )}
        <Link href="/account" className={page === "account" ? "header9__me on" : "header9__me"} aria-label={t("ჩემი ანგარიში")} title={t("ჩემი ანგარიში")}
          aria-current={page === "account" ? "page" : undefined}>
          <Image src="/icons/person-circle.svg" alt="" width={24} height={24} />
        </Link>
      </div>
    </header>
  );
}

/** Tabs follow the page order: wheel → places → quiz → critics (the account is the header's coral block). */
export function SiteTabbar({ page }: { page?: "account" | "privacy" } = {}) {
  const { t, href } = useT();
  const active = useActiveSection();
  const base = page ? href("/") : "";
  const tab = (id: SectionId, label: string, icon: ReactNode) => (
    <a href={`${base}#${id}`} className={!page && active === id ? "on" : undefined} aria-current={!page && active === id ? "true" : undefined}>
      <span className="tabbar__ico">{icon}</span>
      {label}
    </a>
  );
  return (
    <nav className="tabbar only-mobile" aria-label={t("ნავიგაცია")}>
      {tab("wheel", t("აირჩიე"), <HomeIcon />)}
      {tab("paths", t("ადგილები"), <PinIcon />)}
      {tab("persona", t("ტესტი"), <SparkIcon />)}
      {tab("join", t("კრიტიკა"), <PenIcon />)}   {/* short label: fits four tabs at 390px */}
    </nav>
  );
}

const PenIcon = () => <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" fill="currentColor" /></svg>;
const HomeIcon = () => <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z" fill="currentColor" /></svg>;
const PinIcon = () => <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-7 7-12a7 7 0 1 0-14 0c0 5 7 12 7 12zm0-9a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" fill="currentColor" /></svg>;
const SparkIcon = () => <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z" fill="currentColor" /></svg>;
