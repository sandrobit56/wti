/**
 * File:        app/en/privacy/page.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Jarmelishvili
 * Date:        2026-12-30
 * Version:     2026-12-30: Flickr named as a photo source. v1.0
 * Description: The privacy page in English. Same sections and anchors as app/privacy/page.tsx,
 *              which is the original: change both together.
 */
import type { Metadata } from "next";
import { ClearData } from "@/components/ClearData";
import { SiteHeader, SiteTabbar } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import CUTOUTS from "@/data/cutouts.json" with { type: "json" };
import { DISHES } from "@/lib/catalog.ts";
import { EN } from "@/lib/en.ts";
import { inBothLanguages } from "@/lib/site.ts";

type Credit = { author: string; license: string; source: string };
/** one line per dish photo, named the way the English site names the dish */
const PHOTOS = Object.entries(CUTOUTS as Record<string, Credit>)
  .map(([slug, c]) => ({ slug, name: EN[DISHES.find((d) => d.slug === slug)?.name ?? ""] ?? slug, ...c }))
  .sort((a, b) => a.name.localeCompare(b.name, "en"));

export const metadata: Metadata = { title: "Privacy", alternates: { canonical: "/en/privacy", languages: inBothLanguages("/privacy") } };

export default function PrivacyPageEn() {
  return (
    <>
    <SiteHeader page="privacy" />
    <main className="container privacy">
      <h1 className="title9">Privacy</h1>
      <p className="privacy__lead">In short: an account is optional, and the site works fully without one. There are no ads and no tracking. We store your email only if you create an account or fill in the “Become a critic” form yourself.</p>

      <section>
        <h2>Account</h2>
        <ul>
          <li>We store your email, a hash of your password (nobody can see the password itself), your name (if you enter one), and the times you signed up and last signed in.</li>
          <li>Favorites (dishes and places): only what you mark with a heart.</li>
          <li>History (which dish the site picked for you, “Not today”, “I don&apos;t like it”) and your quiz result: only if you turn on “Save my history”. When you turn it off, the saved history and persona are deleted right away.</li>
          <li>We don&apos;t use quiz answers for ads or anything else, only for your own spins.</li>
          <li>The data is kept in Supabase (European Union, Frankfurt). Every table is protected at database level: only you can see your records.</li>
          <li>On the account page you can download everything (JSON) or delete the account. Your favorites, history, persona and critic application are deleted with it.</li>
          <li>An administrator can block an account that breaks the rules; every such action is written to a log.</li>
        </ul>
      </section>

      <section>
        <h2>Location</h2>
        <ul>
          <li>We use it only when you press “My location” yourself.</li>
          <li>We round the coordinates to about 110 meters: the level of a neighborhood, not an address.</li>
          <li>It isn&apos;t stored in the browser: after you reload the page we ask again.</li>
          <li>It is sent to our server only to find nearby places, and it isn&apos;t stored.</li>
          <li>When you press “Nearby places from Google”, the same rounded point is sent to Google.</li>
        </ul>
      </section>

      <section>
        <h2>What your browser stores</h2>
        <p>Filters, the chosen neighborhood, quiz answers, recent spins, your “Not today” and “I don&apos;t like it” lists, and the names added to the table. This stays on this device and isn&apos;t sent to our server. The button below deletes all of it at once.</p>
        <ClearData />
      </section>

      <section id="critics">
        <h2>The “Become a critic” form</h2>
        <ul>
          <li><b>What we store:</b> your name, email, neighborhood and one line (if you fill them in), and the time you gave consent. No phone number, address or location.</li>
          <li><b>Why:</b> only to select critics and contact them. We don&apos;t sell it, share it or send ads.</li>
          <li><b>Where:</b> in a Supabase database (European server). It can&apos;t be read from a browser; only our server has access.</li>
          <li><b>Deletion:</b> write to us and we&apos;ll delete your record. Once the selection is over, we delete the applications that weren&apos;t selected.</li>
        </ul>
      </section>

      <section id="reports">
        <h2>“Something wrong?” reports</h2>
        <ul>
          <li><b>What we store:</b> which dish or place it is about, what is wrong, your note (if you write one) and the time. No name, email, IP address or location. Please don&apos;t put personal information in the note.</li>
          <li><b>Why:</b> only to correct the data about dishes and places.</li>
          <li><b>Where:</b> in a Supabase database; it can&apos;t be read from a browser.</li>
        </ul>
      </section>

      <section>
        <h2>Other services</h2>
        <ul>
          <li><b>Google Maps</b>: the map and place search. Google&apos;s rules: <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">policies.google.com/privacy</a></li>
          <li><b>OpenFreeMap</b>: the tiles of the “Map” view. When you open the map, your browser contacts their server, so they see your IP address, but not your location or the dish. They use no cookies and no tracking.</li>
          <li><b>Wolt, Glovo, Bolt Food</b>: links only; once you are on their site, their rules apply. The link only adds that you came from our site (a utm parameter), nothing about you.</li>
          <li><b>Vercel</b> (hosting): like any host, it keeps a technical log (IP, time of request) for security.</li>
        </ul>
      </section>

      <section id="sources">
        <h2>Sources</h2>
        <ul>
          <li><b>Places</b>: <a href="https://overturemaps.org" target="_blank" rel="noreferrer">Overture Maps Foundation</a> (Places). License depends on the source: CDLA-Permissive-2.0, Apache-2.0 or CC0.</li>
          <li><b>Dish photos</b>: <a href="https://commons.wikimedia.org" target="_blank" rel="noreferrer">Wikimedia Commons</a>, <a href="https://www.flickr.com" target="_blank" rel="noreferrer">Flickr</a>. We removed the backgrounds (which is a change too); author and license for each:</li>
        </ul>
        <ul className="privacy__credits">
          {PHOTOS.map((p) => (
            <li key={p.slug}>{p.name}: <a href={p.source} target="_blank" rel="noreferrer">{p.author}</a>, {p.license}</li>
          ))}
        </ul>
      </section>
    </main>
    <SiteFooter />
    <SiteTabbar page="privacy" />
    </>
  );
}
