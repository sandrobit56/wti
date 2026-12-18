/**
 * File:        app/account/page.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-18
 * Version:     copy without the wheel (2026-12-18). v1.0 — v12a: the user's own account page
 * Description: Name, critic status, persona, favourites, history, the personalization switch,
 *              password, "download my data" and "delete my account". Everything is read through
 *              the user's own session (RLS); only the critic sign-up (matched by e-mail) is read
 *              with the secret key, because that table has no browser policy.
 */
import Link from "next/link";
import { Suspense } from "react";
import { AccountForm } from "@/components/account/AccountForm";
import { requireUser } from "@/lib/account/session.ts";
import { DELETE_WORD } from "@/lib/account/validate.ts";
import { DISHES } from "@/lib/catalog.ts";
import { PERSONAS } from "@/lib/personas.ts";
import type { PersonaId } from "@/lib/quiz.ts";
import { authClient } from "@/lib/supabase/server.ts";
import { serviceClient } from "@/lib/supabase/admin.ts";
import { VENUE_FILE } from "@/lib/venue-data.ts";
import { changeMyPassword, clearHistory, deleteAccount, setPersonalization, signOut, updateName } from "./actions.ts";

const dishName = new Map(DISHES.map((d) => [d.slug, d.name]));
const venueName = new Map(VENUE_FILE.venues.map((v) => [v.id, v.name]));
const KIND_LABEL = { pick: "აირჩია", skip: "დღეს არა", never: "არ მიყვარს" } as const;
const ROLE_LABEL = { user: null, critic: "კრიტიკოსი", partner: "პარტნიორი" } as const;

export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return <Suspense fallback={<p className="acc-muted">იტვირთება…</p>}><Dashboard searchParams={searchParams} /></Suspense>;
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/account">["searchParams"] }) {
  const u = await requireUser();
  const welcome = (await searchParams).welcome === "1";
  const db = await authClient();
  const [consent, favs, events, persona, critic] = await Promise.all([
    db.from("user_consents").select("granted").eq("user_id", u.id).eq("purpose", "personalization").maybeSingle(),
    db.from("favorites").select("kind, ref, created_at").eq("user_id", u.id).order("created_at", { ascending: false }),
    db.from("dish_events").select("dish_slug, kind, at").eq("user_id", u.id).order("at", { ascending: false }).limit(30),
    db.from("persona_results").select("persona, updated_at").eq("user_id", u.id).maybeSingle(),
    serviceClient().from("critic_signups").select("created_at").eq("email", u.email).maybeSingle(),
  ]);
  for (const r of [consent, favs, events, persona, critic]) if (r.error) throw new Error(`account page read failed: ${r.error.code}`);
  const on = consent.data?.granted ?? false;
  const dishes = (favs.data ?? []).filter((f) => f.kind === "dish" && dishName.has(f.ref));
  const venues = (favs.data ?? []).filter((f) => f.kind === "venue" && venueName.has(f.ref));
  const p = persona.data ? PERSONAS[persona.data.persona as PersonaId] : null;
  const role = ROLE_LABEL[u.role];

  return (
    <div className="acc-grid">
      <section className="acc-card acc-hello">
        {welcome && <p className="acc-ok">ანგარიში შეიქმნა — კეთილი იყოს შენი მობრძანება!</p>}
        <h1>გამარჯობა{u.name ? `, ${u.name}` : ""}</h1>
        <p className="acc-muted">{u.email}{role ? ` · ${role}` : ""}</p>
        {u.blocked && <p className="acc-err">ანგარიში დაბლოკილია: მონაცემის ნახვა, ჩამოტვირთვა და წაშლა შეგიძლია, ახალი ცვლილება არ შეინახება.</p>}
        <form action={signOut}><button className="acc-ghost" type="submit">გასვლა</button></form>
      </section>

      <section className="acc-card">
        <h2>კრიტიკოსი</h2>
        {u.role === "critic" ? <p>შენ ჩვენი კრიტიკოსი ხარ. 🎉</p>
          : critic.data ? <p>განაცხადი მივიღეთ ({new Date(critic.data.created_at).toLocaleDateString("ka-GE")}). დაგიკავშირდებით.</p>
          : <p>ჯერ არ გაქვს განაცხადი. <Link href="/#join" className="acc-link">გახდი კრიტიკოსი →</Link></p>}
      </section>

      <section className="acc-card">
        <h2>ჩემი პერსონა</h2>
        {p ? <p><b>{p.name}</b> — {p.line}</p>
          : <p className="acc-muted">{on ? "ტესტი ჯერ არ გაგივლია." : "ტესტის შედეგი მხოლოდ ისტორიის შენახვის ჩართვისას ინახება."} <Link href="/#persona" className="acc-link">ტესტი →</Link></p>}
      </section>

      <section className="acc-card">
        <h2>ფავორიტები</h2>
        {dishes.length + venues.length === 0 ? <p className="acc-muted">გულს დააჭირე კერძზე ან ადგილზე — აქ გამოჩნდება.</p> : (
          <>
            {dishes.length > 0 && <><h3>კერძები</h3><ul className="acc-chips">{dishes.map((d) => <li key={d.ref}>{dishName.get(d.ref)}</li>)}</ul></>}
            {venues.length > 0 && <><h3>ადგილები</h3><ul className="acc-list">{venues.map((v) => <li key={v.ref}>{venueName.get(v.ref)}</li>)}</ul></>}
          </>
        )}
      </section>

      <section className="acc-card">
        <h2>ისტორია</h2>
        <AccountForm action={setPersonalization} className="acc-form acc-form--row">
          <label className="acc-check"><input type="checkbox" name="granted" defaultChecked={on} /><span>შეინახე ჩემი ისტორია და ტესტის შედეგი</span></label>
          <button className="acc-btn acc-btn--sm" type="submit">შენახვა</button>
        </AccountForm>
        <p className="acc-muted">გამორთვისას შენახული ისტორია და პერსონა მაშინვე იშლება.</p>
        {(events.data ?? []).length === 0 ? <p className="acc-muted">ჯერ ცარიელია.</p> : (
          <>
            <ul className="acc-list">
              {(events.data ?? []).map((e, i) => (
                <li key={i}><span>{dishName.get(e.dish_slug) ?? e.dish_slug}</span><span className="acc-muted">{KIND_LABEL[e.kind as keyof typeof KIND_LABEL]} · {new Date(e.at).toLocaleDateString("ka-GE")}</span></li>
              ))}
            </ul>
            <AccountForm action={clearHistory}><button className="acc-ghost" type="submit">ისტორიის წაშლა</button></AccountForm>
          </>
        )}
      </section>

      <section className="acc-card">
        <h2>პროფილი</h2>
        <AccountForm action={updateName} className="acc-form">
          <label>სახელი<input name="name" maxLength={40} defaultValue={u.name ?? ""} /></label>
          <button className="acc-btn acc-btn--sm" type="submit">შენახვა</button>
        </AccountForm>
        <h3>პაროლის შეცვლა</h3>
        <AccountForm action={changeMyPassword} className="acc-form">
          <label>ახალი პაროლი<input type="password" name="password" minLength={12} autoComplete="new-password" required /></label>
          <label>გაიმეორე<input type="password" name="confirm" minLength={12} autoComplete="new-password" required /></label>
          <button className="acc-btn acc-btn--sm" type="submit">შეცვლა</button>
        </AccountForm>
      </section>

      <section className="acc-card acc-danger-zone">
        <h2>ჩემი მონაცემები</h2>
        <p><a className="acc-link" href="/account/export" download>ჩამოტვირთე ყველაფერი (JSON) ↓</a></p>
        <h3>ანგარიშის წაშლა</h3>
        <p className="acc-muted">იშლება ანგარიში, ფავორიტები, ისტორია, პერსონა და კრიტიკოსის განაცხადი. შეუქცევადია.</p>
        <AccountForm action={deleteAccount} className="acc-form">
          <label>ჩაწერე „{DELETE_WORD}“<input name="confirm" autoComplete="off" required /></label>
          <label>პაროლი<input type="password" name="password" autoComplete="current-password" required /></label>
          <button className="acc-danger" type="submit">ანგარიშის წაშლა</button>
        </AccountForm>
      </section>
    </div>
  );
}
