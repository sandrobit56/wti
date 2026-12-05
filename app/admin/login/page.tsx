/**
 * File:        app/admin/login/page.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.1 — e-mail + password (was magic link: blocked by Supabase's
 *              2 e-mails/hour limit and tied to one browser)
 * Description: Supabase Auth password sign-in. Access is still decided by
 *              requireAdmin() (app_admins). Change the password in /admin/account.
 */
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { signInWithPassword } from "../actions.ts";

export default function Login({ searchParams }: PageProps<"/admin/login">) {
  return (
    <div className="adm-login">
      <h1>ადმინში შესვლა</h1>
      <Suspense fallback={null}><Notice searchParams={searchParams} /></Suspense>
      <ActionForm action={signInWithPassword}>
        <label>ელფოსტა<br /><input type="email" name="email" autoComplete="username" required /></label>
        <label>პაროლი<br /><input type="password" name="password" autoComplete="current-password" required /></label>
        <button type="submit">შესვლა</button>
      </ActionForm>
    </div>
  );
}

async function Notice({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  const sp = await searchParams;
  return sp.denied ? <p className="adm-err">ამ ანგარიშს ადმინის უფლება არ აქვს.</p> : null;
}
