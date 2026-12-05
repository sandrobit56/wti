/**
 * File:        app/admin/(panel)/critics/page.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.0 — critic sign-ups
 * Description: Lists "გახდი კრიტიკოსი" applications (personal data — admin only).
 *              Delete honours a person's erasure request (privacy page promises it);
 *              the audit log records only that a row was deleted, not its contents.
 */
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { serviceClient } from "@/lib/supabase/admin.ts";
import { ActionForm } from "@/components/admin/ActionForm";
import { deleteCritic } from "../../actions.ts";

export default function Critics() {
  return (
    <>
      <h1>კრიტიკოსები</h1>
      <Suspense fallback={<p className="adm-muted">იტვირთება…</p>}><List /></Suspense>
    </>
  );
}

async function List() {
  await requireAdmin();
  const { data, error } = await serviceClient().from("critic_signups")
    .select("id,created_at,name,email,district,loves").order("created_at", { ascending: false }).limit(500);
  if (error) throw new Error(`critics: ${error.code}`);
  if (!data.length) return <p className="adm-muted">განაცხადი ჯერ არ არის.</p>;
  return (
    <table className="adm-table">
      <thead><tr><th>როდის</th><th>სახელი</th><th>ელფოსტა</th><th>უბანი</th><th>რა უყვარს</th><th /></tr></thead>
      <tbody>
        {data.map((c) => (
          <tr key={c.id}>
            <td className="adm-muted">{new Date(c.created_at).toLocaleDateString("ka-GE")}</td>
            <td>{c.name}</td>
            <td><a href={`mailto:${c.email}`}>{c.email}</a></td>
            <td>{c.district ?? "—"}</td>
            <td>{c.loves ?? "—"}</td>
            <td>
              <ActionForm action={deleteCritic} confirm={`წავშალო ${c.name}-ის განაცხადი? ეს შეუქცევადია.`}>
                <input type="hidden" name="id" value={c.id} />
                <button className="adm-danger" type="submit">წაშლა</button>
              </ActionForm>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
