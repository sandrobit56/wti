/**
 * File:        app/privacy/page.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Jarmelishvili
 * Date:        2026-12-30
 * Version:     2026-12-30: Flickr named as a photo source. 2026-12-27: linked to its English version (hreflang). v1.8 — "წყაროები": every dish photo with its author and licence, and the place data's source.
 *              The footer and hero no longer show credits (Figma 412:3), and CC BY / BY-SA need them
 *              somewhere reachable — this page, linked from every footer. copy without the wheel (2026-12-18). v1.7 — v12 (Figma 363:2360): shared footer; v1.6 — site header + tab bar, title on the shared type scale; v1.5 — accounts (v12a): what an account stores, consent, export and deletion;
 *              v1.4 — data reports section; was v1.3 — referral parameters on delivery links explained; v1.2 — review: lists the table names kept in the browser and the map tile server
 *              (OpenFreeMap) that sees the visitor's IP; v1.1 — critic sign-up
 * Description: Privacy page — what the app processes, where, and for how long, in
 *              plain Georgian; plus a button that deletes everything stored in this
 *              browser. The English text is app/en/privacy/page.tsx: change both. Must stay in sync with lib/security.ts, components/Home.tsx
 *              (storage) and the API routes. Update this page whenever data handling changes.
 */
import type { Metadata } from "next";
import { ClearData } from "@/components/ClearData";
import { SiteHeader, SiteTabbar } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import CUTOUTS from "@/data/cutouts.json" with { type: "json" };
import { DISHES } from "@/lib/catalog.ts";
import { inBothLanguages } from "@/lib/site.ts";

type Credit = { author: string; license: string; source: string };
/** one line per dish photo, named the way the site names the dish */
const PHOTOS = Object.entries(CUTOUTS as Record<string, Credit>)
  .map(([slug, c]) => ({ slug, name: DISHES.find((d) => d.slug === slug)?.name ?? slug, ...c }))
  .sort((a, b) => a.name.localeCompare(b.name, "ka"));

export const metadata: Metadata = { title: "კონფიდენციალურობა", alternates: { canonical: "/privacy", languages: inBothLanguages("/privacy") } };

export default function PrivacyPage() {
  return (
    <>
    <SiteHeader page="privacy" />
    <main className="container privacy">
      <h1 className="title9">კონფიდენციალურობა</h1>
      <p className="privacy__lead">მოკლედ: ანგარიში არასავალდებულოა — საიტი მის გარეშეც სრულად მუშაობს. რეკლამა და თვალთვალი არ არის. ელფოსტას ვინახავთ მხოლოდ მაშინ, თუ თავად შექმნი ანგარიშს ან შეავსებ „გახდი კრიტიკოსი“ ფორმას.</p>

      <section>
        <h2>ანგარიში</h2>
        <ul>
          <li>ვინახავთ: ელფოსტას, პაროლის ჰეშს (თავად პაროლს ვერავინ ხედავს), სახელს (თუ ჩაწერ), რეგისტრაციისა და ბოლო შესვლის დროს.</li>
          <li>ფავორიტები (კერძები და ადგილები) — მხოლოდ ის, რასაც გულით მონიშნავ.</li>
          <li>ისტორია (რა კერძი აგირჩია საიტმა, „დღეს არა“, „არ მიყვარს“) და ტესტის შედეგი — მხოლოდ მაშინ, თუ ჩართავ „შეინახე ჩემი ისტორია“. გამორთვისას შენახული ისტორია და პერსონა მაშინვე იშლება.</li>
          <li>ტესტის პასუხებს რეკლამისთვის ან სხვა მიზნით არ ვიყენებთ — მხოლოდ შენი ბორბლისთვის.</li>
          <li>მონაცემი ინახება Supabase-ში (ევროკავშირი, ფრანკფურტი). თითოეულ ცხრილზე ბაზის დონეზე დაცვაა: შენს ჩანაწერებს მხოლოდ შენ ხედავ.</li>
          <li>ანგარიშის გვერდზე შეგიძლია ჩამოტვირთო ყველაფერი (JSON) ან წაშალო ანგარიში — მასთან ერთად იშლება ფავორიტები, ისტორია, პერსონა და კრიტიკოსის განაცხადი.</li>
          <li>ადმინისტრატორს შეუძლია ანგარიშის დაბლოკვა წესების დარღვევისას; ყოველი ასეთი ქმედება ჟურნალში იწერება.</li>
        </ul>
      </section>

      <section>
        <h2>ლოკაცია</h2>
        <ul>
          <li>მხოლოდ მაშინ ვიყენებთ, როცა თავად დააჭერ „ჩემი ლოკაცია“-ს.</li>
          <li>კოორდინატებს ~110 მეტრამდე ვამრგვალებთ — უბნის დონე, არა მისამართი.</li>
          <li>ბრაუზერში არ ინახება: გვერდის განახლების მერე ხელახლა გკითხავთ.</li>
          <li>ჩვენს სერვერს ეგზავნება მხოლოდ ახლომდებარე ადგილების დასათვლელად და არ ინახება.</li>
          <li>„ახლოს მყოფი ადგილები Google-იდან“-ზე დაჭერისას იგივე გამრგვალებული წერტილი ეგზავნება Google-ს.</li>
        </ul>
      </section>

      <section>
        <h2>რას ინახავს შენი ბრაუზერი</h2>
        <p>ფილტრები, არჩეული უბანი, ტესტის პასუხები, ბოლო დატრიალებები, „დღეს არა“ და „არ მიყვარს“ სიები, სუფრაზე დამატებული სახელები. ეს მხოლოდ ამ მოწყობილობაზეა — ჩვენს სერვერზე არ იგზავნება. ქვემოთ ღილაკი ყველაფერს ერთად შლის.</p>
        <ClearData />
      </section>

      <section id="critics">
        <h2>„გახდი კრიტიკოსი“ ფორმა</h2>
        <ul>
          <li><b>რას ვინახავთ:</b> სახელს, ელფოსტას, უბანს და ერთ ხაზს (თუ შეავსებ), და თანხმობის დროს. ტელეფონს, მისამართს და ლოკაციას — არა.</li>
          <li><b>რისთვის:</b> მხოლოდ კრიტიკოსების შესარჩევად და დასაკავშირებლად. არ ვყიდით, არ ვაზიარებთ, რეკლამას არ ვგზავნით.</li>
          <li><b>სად:</b> Supabase-ის მონაცემთა ბაზაში (ევროპული სერვერი). ბრაუზერიდან წაკითხვა შეუძლებელია — წვდომა მხოლოდ ჩვენს სერვერს აქვს.</li>
          <li><b>წაშლა:</b> მოგვწერე, და შენს ჩანაწერს წავშლით. შერჩევის დასრულების შემდეგ შეურჩეველ განაცხადებს ვშლით.</li>
        </ul>
      </section>

      <section id="reports">
        <h2>„რამე არასწორია?“ შეტყობინება</h2>
        <ul>
          <li><b>რას ვინახავთ:</b> რომელ კერძს ან ადგილს ეხება, რა არის არასწორი, შენს შენიშვნას (თუ დაწერ) და დროს. სახელს, ელფოსტას, IP მისამართს და ლოკაციას — არა. შენიშვნაში პირად ინფორმაციას ნუ დაწერ.</li>
          <li><b>რისთვის:</b> მხოლოდ კერძებისა და ადგილების მონაცემების გასასწორებლად.</li>
          <li><b>სად:</b> Supabase-ის მონაცემთა ბაზაში; ბრაუზერიდან წაკითხვა შეუძლებელია.</li>
        </ul>
      </section>

      <section>
        <h2>სხვა სერვისები</h2>
        <ul>
          <li><b>Google Maps</b> — რუკა და ადგილების ძებნა. Google-ის წესები: <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">policies.google.com/privacy</a></li>
          <li><b>OpenFreeMap</b> — „რუკა“ ხედის ფილები. რუკის გახსნისას შენი ბრაუზერი მათ სერვერს მიმართავს, ამიტომ მათ ხედავენ შენს IP მისამართს; ლოკაციას და კერძს — არა. ქუქი-ფაილები და თვალთვალი არ აქვთ.</li>
          <li><b>Wolt, Glovo, Bolt Food</b> — მხოლოდ ბმულები; მათ გვერდზე გადასვლისას მათი წესები მოქმედებს. ბმულს ემატება მხოლოდ ის, რომ ჩვენი საიტიდან მიხვედი (utm პარამეტრი) — შენს შესახებ არაფერი.</li>
          <li><b>Vercel</b> (ჰოსტინგი) — როგორც ნებისმიერ საიტს, ტექნიკური ჟურნალი აქვს (IP, მოთხოვნის დრო) უსაფრთხოებისთვის.</li>
        </ul>
      </section>

      <section id="sources">
        <h2>წყაროები</h2>
        <ul>
          <li><b>ადგილები</b> — <a href="https://overturemaps.org" target="_blank" rel="noreferrer">Overture Maps Foundation</a> (Places). ლიცენზია წყაროს მიხედვით: CDLA-Permissive-2.0, Apache-2.0 ან CC0.</li>
          <li><b>კერძების ფოტოები</b> — <a href="https://commons.wikimedia.org" target="_blank" rel="noreferrer">Wikimedia Commons</a>, <a href="https://www.flickr.com" target="_blank" rel="noreferrer">Flickr</a>. ფონი მოვაშორეთ (ესეც ცვლილებაა); ავტორი და ლიცენზია თითოეულზე:</li>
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
