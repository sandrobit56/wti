/**
 * File:        app/admin/(panel)/page.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.0 — overview: counts that need attention
 * Description: Reports by status, critic sign-ups, corrections, last admin actions.
 *              Counts use head-only queries (no rows leave the DB).
 */
import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { serviceClient } from "@/lib/supabase/admin.ts";
import { VENUE_FILE } from "@/lib/venue-data.ts";

export default function Overview() {
  return (
    <>
      <h1>მიმოხილვა</h1>
      <Suspense fallback={<p className="adm-muted">იტვირთება…</p>}><Stats /></Suspense>
    </>
  );
}

async function count(table: string, filter?: [string, string]) {
  let q = serviceClient().from(table).select("*", { count: "exact", head: true });
  if (filter) q = q.eq(filter[0], filter[1]);
  const { count: n, error } = await q;
  if (error) throw new Error(`count ${table}: ${error.code}`);
  return n ?? 0;
}

async function Stats() {
  const admin = await requireAdmin();
  const [fresh, reviewing, fixed, critics, corrections] = await Promise.all([
    count("data_reports", ["status", "new"]), count("data_reports", ["status", "reviewing"]),
    count("data_reports", ["status", "fixed"]), count("critic_signups"), count("venue_corrections"),
  ]);
  const { data: recent } = await serviceClient().from("admin_audit").select("at,action,target").order("at", { ascending: false }).limit(5);
  return (
    <>
      <p className="adm-muted">შესული ხარ როგორც {admin.email}</p>
      <div className="adm-cards">
        <Link className="adm-card" href="/admin/reports?status=new"><b>{fresh}</b><span>ახალი რეპორტი</span></Link>
        <Link className="adm-card" href="/admin/reports?status=reviewing"><b>{reviewing}</b><span>განიხილება</span></Link>
        <Link className="adm-card" href="/admin/reports?status=fixed"><b>{fixed}</b><span>შესწორდა</span></Link>
        <Link className="adm-card" href="/admin/critics"><b>{critics}</b><span>კრიტიკოსის განაცხადი</span></Link>
        <Link className="adm-card" href="/admin/venues"><b>{corrections}</b><span>ადგილის შესწორება</span></Link>
        <div className="adm-card"><b>{VENUE_FILE.venues.length}</b><span>ადგილი მონაცემებში ({VENUE_FILE.release ?? "Overture"})</span></div>
      </div>
      <h2>ბოლო მოქმედებები</h2>
      {recent?.length ? (
        <table className="adm-table"><tbody>
          {recent.map((r) => <tr key={r.at + r.target}><td className="adm-muted">{new Date(r.at).toLocaleString("ka-GE")}</td><td>{r.action}</td><td>{r.target}</td></tr>)}
        </tbody></table>
      ) : <p className="adm-muted">ჯერ არაფერი.</p>}
    </>
  );
}
