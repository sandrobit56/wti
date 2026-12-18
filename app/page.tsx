/**
 * File:        app/page.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-18
 * Version:     v2.5 — the hero is no longer a wheel: components/Home (HeroField → places → persona → critics). v2.4 — footer moved to components/SiteFooter (shared with account + privacy). v2.3 — v12 footer (Figma 334:1771): one row on a cream→blush gradient with the rings shader;
 *              the coral wordmark band is gone. v2.2 — v11 editorial footer: wordmark band + one hairline row; v2.1 — intro curtain (components/Intro.tsx) + pre-paint "seen" flag
 *              v2.0 — Figma L1 (desktop) / L2 (mobile) structure
 * Description: Landing = the "სუფრის ველი" hero. Header (nav · logo · nav), the interactive
 *              page body (client-only), footer with data attribution, and the
 *              mobile tab bar. Links to pages that don't exist yet are marked "მალე".
 */
import { HomeClient } from "@/components/HomeClient";
import { Intro } from "@/components/Intro";
import { SiteHeader, SiteTabbar } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

// Runs before first paint: if the intro was already played this session, hide it
// via <html data-intro="seen"> so returning visitors never see it flash.
const INTRO_FLAG = `try{if(sessionStorage.getItem("wti:intro"))document.documentElement.dataset.intro="seen"}catch(e){}`;

export default function Home() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: INTRO_FLAG }} />
      <Intro />
      <SiteHeader />

      <main>
        <HomeClient />
      </main>

      <SiteFooter />

      <SiteTabbar />
    </>
  );
}
