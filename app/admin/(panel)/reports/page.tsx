/**
 * File:        app/admin/(panel)/reports/page.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.0 — triage "რამე არასწორია?" reports
 * Description: Filter by status (default: new). Each row shows the dish, the venue
 *              (resolved from our venue data), the claim and note, and a form to move
 *              it new → reviewing → fixed/rejected with a resolution. Audited.
 */
import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { REPORT_STATUSES, isReportStatus } from "@/lib/admin/validate.ts";
import { serviceClient } from "@/lib/supabase/admin.ts";
import { VENUE_FILE } from "@/lib/venue-data.ts";
import { DISHES } from "@/lib/catalog.ts";
import { CLAIMS, type Claim } from "@/lib/reports.ts";
import { ActionForm } from "@/components/admin/ActionForm";
import { updateReport } from "../../actions.ts";

const STATUS_KA = { new: "ახალი", reviewing: "განიხილება", fixed: "შესწორდა", rejected: "უარყოფილი" } as const;
const DISH = new Map(DISHES.map((d) => [d.slug, d.name]));
const VENUE = new Map(VENUE_FILE.venues.map((v) => [v.id, v]));

export default function Reports({ searchParams }: PageProps<"/admin/reports">) {
  return (
    <>
      <h1>რეპორტები</h1>
      <Suspense fallback={<p className="adm-muted">იტვირთება…</p>}><List searchParams={searchParams} /></Suspense>
    </>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/admin/reports">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = isReportStatus(sp.status) ? sp.status : "new";
  const { data, error } = await serviceClient().from("data_reports")
    .select("id,created_at,dish_slug,venue_id,claim,note,status,resolution").eq("status", status)
    .order("created_at", { ascending: status === "new" }).limit(200);
  if (error) throw new Error(`reports: ${error.code}`);
  return (
    <>
      <nav className="adm-tabs">
        {REPORT_STATUSES.map((s) => <Link key={s} href={`/admin/reports?status=${s}`} aria-current={s === status ? "page" : undefined}>{STATUS_KA[s]}</Link>)}
      </nav>
      {!data.length ? <p className="adm-muted">ამ სტატუსით რეპორტი არ არის.</p> : (
        <table className="adm-table">
          <thead><tr><th>როდის</th><th>კერძი / ადგილი</th><th>რა არის არასწორი</th><th>მოქმედება</th></tr></thead>
          <tbody>
            {data.map((r) => {
              const v = r.venue_id ? VENUE.get(r.venue_id) : null;
              return (
                <tr key={r.id}>
                  <td className="adm-muted">{new Date(r.created_at).toLocaleString("ka-GE")}<br />#{r.id}</td>
                  <td><b>{DISH.get(r.dish_slug) ?? r.dish_slug}</b>
                    {r.venue_id && <><br />{v ? v.name : "ადგილი აღარ არის მონაცემებში"}<br /><span className="adm-muted">{v?.address ?? ""} · {r.venue_id}</span></>}
                  </td>
                  <td><span className={`adm-pill adm-pill--${r.status}`}>{CLAIMS[r.claim as Claim] ?? r.claim}</span>{r.note && <p>{r.note}</p>}</td>
                  <td>
                    <ActionForm action={updateReport}>
                      <input type="hidden" name="id" value={r.id} />
                      <select name="status" defaultValue={r.status} aria-label="სტატუსი">
                        {REPORT_STATUSES.map((s) => <option key={s} value={s}>{STATUS_KA[s]}</option>)}
                      </select>
                      <input type="text" name="resolution" defaultValue={r.resolution ?? ""} placeholder="რა გავაკეთეთ / რატომ" maxLength={300} aria-label="გადაწყვეტა" />
                      <button type="submit">შენახვა</button>
                    </ActionForm>
                    {r.venue_id && v && <Link className="adm-muted" href={`/admin/venues?q=${r.venue_id}`}>→ ადგილის შესწორება</Link>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}
