/**
 * File:        app/account/login/page.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-18
 * Version:     copy without the wheel (2026-12-18). v1.1 — v12 (Figma 363:2089/2155): card titles visually hidden — the tabs name the form; v1.0 — v12a: e-mail + password
 * Description: Sign in or create an account. ?mode=signup opens the second form. The history
 *              opt-in is unticked by default (consent must be a choice, not a default). No
 *              "forgot password" yet: it needs an e-mail sender (custom SMTP) — see admin-v1.md.
 */
import Link from "next/link";
import { Suspense } from "react";
import { AccountForm } from "@/components/account/AccountForm";
import { signIn, signUp } from "../actions.ts";

export default function Login({ searchParams }: PageProps<"/account/login">) {
  return <Suspense fallback={null}><Forms searchParams={searchParams} /></Suspense>;
}

async function Forms({ searchParams }: { searchParams: PageProps<"/account/login">["searchParams"] }) {
  const signup = (await searchParams).mode === "signup";
  return (
    <div className="acc-login">
      <nav className="acc-switch" aria-label="შესვლა ან რეგისტრაცია">
        <Link href="/account/login" aria-current={signup ? undefined : "page"}>შესვლა</Link>
        <Link href="/account/login?mode=signup" aria-current={signup ? "page" : undefined}>რეგისტრაცია</Link>
      </nav>
      {signup ? (
        <section className="acc-card">
          <h1 className="sr-only">ანგარიშის შექმნა</h1>   {/* Figma 363:2155: the tabs say it; kept for screen readers */}
          <p className="acc-lead">ფავორიტები, ტესტის შედეგი და ისტორია ყველა მოწყობილობაზე. ანგარიშის გარეშეც ყველაფერი მუშაობს.</p>
          <AccountForm action={signUp} className="acc-form">
            <label><span>სახელი <span className="acc-muted">(არასავალდებულო)</span></span><input name="name" maxLength={40} autoComplete="nickname" /></label>
            <label>ელფოსტა<input type="email" name="email" autoComplete="email" required /></label>
            <label><span>პაროლი <span className="acc-muted">(მინ. 12 სიმბოლო)</span></span><input type="password" name="password" minLength={12} autoComplete="new-password" required /></label>
            <label>გაიმეორე პაროლი<input type="password" name="confirm" minLength={12} autoComplete="new-password" required /></label>
            <input className="acc-hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <label className="acc-check"><input type="checkbox" name="personalization" /><span>შეინახე ჩემი ისტორია და ტესტის შედეგი, რომ კერძი უკეთ შემირჩიოს. <span className="acc-muted">ნებისმიერ დროს გამორთავ — წაიშლება.</span></span></label>
            <label className="acc-check"><input type="checkbox" name="terms" required /><span>გავეცანი <Link href="/privacy" target="_blank" className="acc-link">კონფიდენციალურობის წესებს</Link></span></label>
            <button className="acc-btn" type="submit">შექმნა</button>
          </AccountForm>
        </section>
      ) : (
        <section className="acc-card">
          <h1 className="sr-only">შესვლა</h1>
          <AccountForm action={signIn} className="acc-form">
            <label>ელფოსტა<input type="email" name="email" autoComplete="username" required /></label>
            <label>პაროლი<input type="password" name="password" autoComplete="current-password" required /></label>
            <button className="acc-btn" type="submit">შესვლა</button>
          </AccountForm>
          <p className="acc-muted">პაროლი დაგავიწყდა? ჯერჯერობით მოგვწერე — აღდგენის ბმული მალე დაემატება.</p>
        </section>
      )}
    </div>
  );
}
