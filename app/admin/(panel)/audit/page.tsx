/**
 * File:        app/admin/(panel)/audit/page.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.0 — admin audit log (read-only)
 * Description: The last 200 admin changes: when, who, what, before/after.
 *              There is no edit or delete here on purpose — a log you can edit is not a log.
 */
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { serviceClient } from "@/lib/supabase/admin.ts";

export default function Audit() {
  return (
    <>
      <h1>ჟურნალი</h1>
      <Suspense fallback={<p className="adm-muted">იტვირთება…</p>}><List /></Suspense>
    </>
  );
}

async function List() {
  const admin = await requireAdmin();
  const { data, error } = await serviceClient().from("admin_audit").select("id,at,actor,action,target,detail").order("at", { ascending: false }).limit(200);
  if (error) throw new Error(`audit: ${error.code}`);
  if (!data.length) return <p className="adm-muted">ჯერ ჩანაწერი არ არის.</p>;
  return (
    <table className="adm-table">
      <thead><tr><th>როდის</th><th>ვინ</th><th>მოქმედება</th><th>რაზე</th><th>დეტალი</th></tr></thead>
      <tbody>
        {data.map((r) => (
          <tr key={r.id}>
            <td className="adm-muted">{new Date(r.at).toLocaleString("ka-GE")}</td>
            <td className="adm-muted">{r.actor === admin.id ? admin.email : r.actor.slice(0, 8)}</td>
            <td>{r.action}</td>
            <td>{r.target}</td>
            <td><pre>{JSON.stringify(r.detail, null, 1)}</pre></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
