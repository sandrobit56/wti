/**
 * File:        components/SiteFooter.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-19
 * Version:     v14.0 — a refined last frame: one quiet row (logo · the four sections · privacy),
 *              the data credits that used to sit in section 2, and the name set very large and cropped
 *              by the frame's bottom edge, as one closing image. v13 — logo + privacy link on the rings shader.
 * Description: The one footer for every page (home, account, privacy). Links point to "/#section" so the
 *              same footer works away from the home page. Styles: app/v14.css (.foot14).
 */
import Image from "next/image";
import Link from "next/link";

const LINKS = [
  { id: "wheel", label: "აირჩიე" },
  { id: "paths", label: "ადგილები" },
  { id: "persona", label: "ტესტი" },
  { id: "join", label: "კრიტიკოსი" },
] as const;

export function SiteFooter() {
  return (
    <footer className="foot14">
      <div className="foot14__row">
        <Link href="/#wheel" className="foot14__logo" aria-label="რა ვჭამოთ? — მთავარი"><Image src="/logo.svg" alt="" width={44} height={40} /></Link>
        <nav className="foot14__nav" aria-label="სექციები">
          {LINKS.map((l) => <Link key={l.id} href={`/#${l.id}`}>{l.label}</Link>)}
        </nav>
        <Link href="/privacy" className="foot14__nav-end">კონფიდენციალურობა</Link>
      </div>
      <p className="foot14__credit">თბილისი · ადგილები: Overture Maps · ფოტოები: Wikimedia Commons</p>
      <p className="foot14__word" aria-hidden="true">რა ვჭამოთ?</p>
    </footer>
  );
}
