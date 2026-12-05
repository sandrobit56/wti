/**
 * File:        app/admin/(panel)/venues/page.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.0 — venue corrections (exclude / recategorize) + publish
 * Description: Search our Overture venue data by name or id, then exclude a venue
 *              or replace its categories, with a reason. Changes are stored in
 *              Supabase venue_corrections and reach the site on "გამოქვეყნება"
 *              (a rebuild that pulls and validates them — scripts/pull-corrections.mjs).
 */
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { serviceClient } from "@/lib/supabase/admin.ts";
import { VENUE_FILE } from "@/lib/venue-data.ts";
import { ActionForm } from "@/components/admin/ActionForm";
import { deleteCorrection, publishCorrections, saveCorrection } from "../../actions.ts";

/** Raw data (before corrections) so an excluded venue can still be found and restored. */
import raw from "@/data/venues.json";
import type { Venue } from "@/lib/places.ts";
const ALL = (raw as { venues: Venue[] }).venues;

export default function Venues({ searchParams }: PageProps<"/admin/venues">) {
  return (
    <>
      <h1>ადგილების შესწორებები</h1>
      <Suspense fallback={<p className="adm-muted">იტვირთება…</p>}><Body searchParams={searchParams} /></Suspense>
    </>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/admin/venues">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase().slice(0, 80) : "";
  const hits = q.length >= 2 ? ALL.filter((v) => v.id === q || v.name.toLowerCase().includes(q)).slice(0, 30) : [];
  const db = serviceClient();
  const [{ data: rows, error }, { data: lastPublish }] = await Promise.all([
    db.from("venue_corrections").select("venue_id,action,cats,reason,checked,checked_by,updated_at").order("updated_at", { ascending: false }),
    db.from("admin_audit").select("at").eq("action", "corrections.publish").order("at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (error) throw new Error(`corrections: ${error.code}`);
  const byId = new Map(ALL.map((v) => [v.id, v]));
  const pending = rows.filter((r) => !lastPublish || r.updated_at > lastPublish.at).length;

  return (
    <>
      <ActionForm action={publishCorrections}>
        <button type="submit">გამოქვეყნება</button>
        <span className="adm-muted">
          {lastPublish ? `ბოლოს: ${new Date(lastPublish.at).toLocaleString("ka-GE")}` : "ჯერ არ გამოქვეყნებულა"}
          {pending ? ` · ${pending} ცვლილება ელოდება` : ""} · საიტზე ჩანს ~1 წუთში, build ამოწმებს ყველა შესწორებას
        </span>
      </ActionForm>

      <h2>მოძებნე ადგილი</h2>
      <form className="adm-fs" action="/admin/venues">
        <input type="search" name="q" defaultValue={q} placeholder="სახელი ან id" aria-label="ძებნა" />
        <button className="adm-ghost" type="submit">ძებნა</button>
        <span className="adm-muted">{VENUE_FILE.venues.length} ადგილი · {VENUE_FILE.release ?? ""}</span>
      </form>
      {q && !hits.length && <p className="adm-muted">ვერაფერი მოიძებნა.</p>}
      {hits.length > 0 && (
        <table className="adm-table" style={{ marginTop: 12 }}>
          <thead><tr><th>ადგილი</th><th>კატეგორიები (Overture)</th><th>შესწორება</th></tr></thead>
          <tbody>
            {hits.map((v) => (
              <tr key={v.id}>
                <td><b>{v.name}</b><br /><span className="adm-muted">{v.address ?? ""}<br />{v.id}</span></td>
                <td className="adm-muted">{v.cats.join(", ")}</td>
                <td>
                  <ActionForm action={saveCorrection}>
                    <input type="hidden" name="venue_id" value={v.id} />
                    <select name="action" defaultValue="exclude" aria-label="მოქმედება">
                      <option value="exclude">ამოღება</option>
                      <option value="recategorize">კატეგორიის შეცვლა</option>
                    </select>
                    <input type="text" name="cats" placeholder="georgian_restaurant, cafe (შეცვლისას)" aria-label="ახალი კატეგორიები" />
                    <input type="text" name="reason" placeholder="მიზეზი (5–300)" maxLength={300} required aria-label="მიზეზი" />
                    <button type="submit">შენახვა</button>
                  </ActionForm>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>მოქმედი შესწორებები ({rows.length})</h2>
      {!rows.length ? <p className="adm-muted">შესწორება არ არის.</p> : (
        <table className="adm-table">
          <thead><tr><th>ადგილი</th><th>მოქმედება</th><th>მიზეზი</th><th>ვინ / როდის</th><th /></tr></thead>
          <tbody>
            {rows.map((r) => {
              const v = byId.get(r.venue_id);
              return (
                <tr key={r.venue_id}>
                  <td><b>{v?.name ?? "⚠ აღარ არის მონაცემებში — build ჩავარდება"}</b><br /><span className="adm-muted">{r.venue_id}</span></td>
                  <td>{r.action === "exclude" ? "ამოღებულია" : <>კატეგორია → {r.cats?.join(", ")}</>}</td>
                  <td>{r.reason}</td>
                  <td className="adm-muted">{r.checked_by}<br />{r.checked}</td>
                  <td>
                    <ActionForm action={deleteCorrection} confirm="წავშალო ეს შესწორება? ადგილი დაუბრუნდება Overture-ის ორიგინალ მონაცემს.">
                      <input type="hidden" name="venue_id" value={r.venue_id} />
                      <button className="adm-danger" type="submit">წაშლა</button>
                    </ActionForm>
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
