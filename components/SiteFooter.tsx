/**
 * File:        components/SiteFooter.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-24
 * Version:     v14.3 — only the logo, centred, and the privacy link. The large name and the clouds are gone.
 *              v14.2 — the name whole, one link under it, clouds as the ground. v14.1 — Figma 412:3: only the logo, the privacy link and the large cropped name. The section
 *              links (the header and tab bar already have them) and the credits line are gone; the
 *              credits now live on the privacy page ("წყაროები"), which the one link here reaches.
 *              v14.0 — one quiet row, credits, the name as the closing image.
 * Description: The one footer for every page (home, account, privacy). Styles: app/v14.css (.foot14).
 */
import Image from "next/image";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="foot14">
      <Link href="/" className="foot14__logo" aria-label="რა ვჭამოთ? — მთავარი"><Image src="/logo.svg" alt="" width={96} height={96} unoptimized /></Link>
      <Link href="/privacy" className="foot14__link">კონფიდენციალურობა და წყაროები</Link>
    </footer>
  );
}
