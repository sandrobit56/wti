/**
 * File:        app/privacy/page.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-03
 * Version:     v1.4 — data reports section; was v1.3 — referral parameters on delivery links explained; v1.2 — review: lists the table names kept in the browser and the map tile server
 *              (OpenFreeMap) that sees the visitor's IP; v1.1 — critic sign-up
 * Description: Privacy page — what the app processes, where, and for how long, in
 *              plain Georgian; plus a button that deletes everything stored in this
 *              browser. Must stay in sync with lib/security.ts, components/Randomizer.tsx
 *              (storage) and the API routes. Update this page whenever data handling changes.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { ClearData } from "@/components/ClearData";

export const metadata: Metadata = { title: "კონფიდენციალურობა", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <main className="container privacy">
      <Link href="/" className="link">← მთავარზე</Link>
      <h1>კონფიდენციალურობა</h1>
      <p className="privacy__lead">მოკლედ: ანგარიში არ გვაქვს, რეკლამა და თვალთვალი არ არის. სახელს და ელფოსტას ვინახავთ მხოლოდ მაშინ, თუ თავად შეავსებ „გახდი კრიტიკოსი“ ფორმას.</p>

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
        <p>ფილტრები, არჩეული უბანი, ტესტის პასუხები, ბოლო დატრიალებები, „დღეს არა“ და „არ მიყვარს“ სიები, სუფრაზე დამატებული სახელები, თამაშის რეკორდი. ეს მხოლოდ ამ მოწყობილობაზეა — ჩვენს სერვერზე არ იგზავნება. ქვემოთ ღილაკი ყველაფერს ერთად შლის.</p>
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
    </main>
  );
}
