/**
 * File:        app/admin/(panel)/account/page.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.0 — change the admin password
 * Description: Supabase updateUser({password}) for the signed-in admin. Audited
 *              (the event only — never the password).
 */
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { ActionForm } from "@/components/admin/ActionForm";
import { changePassword } from "../../actions.ts";

export default function Account() {
  return (
    <>
      <h1>ანგარიში</h1>
      <Suspense fallback={<p className="adm-muted">იტვირთება…</p>}><Body /></Suspense>
    </>
  );
}

async function Body() {
  const admin = await requireAdmin();
  return (
    <>
      <p className="adm-muted">{admin.email}</p>
      <h2>პაროლის შეცვლა</h2>
      <ActionForm action={changePassword}>
        <input type="password" name="password" autoComplete="new-password" placeholder="ახალი პაროლი (12+)" required minLength={12} aria-label="ახალი პაროლი" />
        <input type="password" name="confirm" autoComplete="new-password" placeholder="გაიმეორე" required minLength={12} aria-label="გაიმეორე პაროლი" />
        <button type="submit">შეცვლა</button>
      </ActionForm>
    </>
  );
}
