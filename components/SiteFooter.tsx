/**
 * File:        components/SiteFooter.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-24
 * Version:     v14.2 — the name whole, one link under it, and the hero's clouds as the ground. The logo is gone
 *              (it repeated the name). v14.1 — Figma 412:3: only the logo, the privacy link and the large cropped name. The section
 *              links (the header and tab bar already have them) and the credits line are gone; the
 *              credits now live on the privacy page ("წყაროები"), which the one link here reaches.
 *              v14.0 — one quiet row, credits, the name as the closing image.
 * Description: The one footer for every page (home, account, privacy). Styles: app/v14.css (.foot14).
 */
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="foot14">
      <p className="foot14__word" aria-hidden="true">რა ვჭამოთ?</p>
      <Link href="/privacy" className="foot14__link">კონფიდენციალურობა და წყაროები</Link>
    </footer>
  );
}
