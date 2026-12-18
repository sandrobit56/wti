/**
 * File:        components/SiteFooter.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-18
 * Version:     copy without the wheel (2026-12-18). v1.0 — v12 (Figma 334:1771, also on 363:2089/2155/2238/2360)
 * Description: The one footer for every page (home, account, privacy): logo, tagline, privacy link on
 *   a cream→blush gradient with the rings shader and the cloud pattern (styles in app/v12.css).
 *   One component so the pages can't drift apart again.
 */
import Image from "next/image";
import Link from "next/link";
import { FigmaFill9 } from "./FigmaShaders";

export function SiteFooter() {
  return (
    <footer className="footer footer11 footer12">
      <FigmaFill9 name="footerRings" className="footer12__rings" />
      <div className="footer11__row">
        <Image src="/logo.svg" alt="რა ვჭამოთ?" width={45} height={45} />
        <span>თეფში, რომელიც შენ მაგივრად გადაწყვეტს · თბილისი</span>
        <Link href="/privacy" className="footer__link">კონფიდენციალურობა</Link>
      </div>
    </footer>
  );
}
