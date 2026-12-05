/**
 * File:        app/admin/login/page.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.0 — magic-link sign-in
 * Description: E-mail → Supabase sends a one-time link → /admin/auth/callback.
 *              No passwords to leak. Only existing users get a link, and only users
 *              in app_admins get past requireAdmin().
 */
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { sendLoginLink } from "../actions.ts";

export default function Login({ searchParams }: PageProps<"/admin/login">) {
  return (
    <div className="adm-login">
      <h1>ადმინში შესვლა</h1>
      <Suspense fallback={null}><Notice searchParams={searchParams} /></Suspense>
      <ActionForm action={sendLoginLink}>
        <label>ელფოსტა<br /><input type="email" name="email" autoComplete="email" required /></label>
        <button type="submit">ბმულის გაგზავნა</button>
      </ActionForm>
    </div>
  );
}

async function Notice({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  const sp = await searchParams;
  if (sp.denied) return <p className="adm-err">ამ ანგარიშს ადმინის უფლება არ აქვს.</p>;
  if (sp.error) return <p className="adm-err">ბმული ვადაგასულია ან უკვე გამოყენებული — მოითხოვე ახალი.</p>;
  return null;
}
