/**
 * File:        app/admin/(panel)/users/page.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-09
 * Version:     v1.0 — v12a user list
 * Description: All accounts, newest first, 50 per page, searchable by e-mail or name. Reads go
 *              through admin_list_users() (security definer, executable only with the secret key),
 *              because auth.users is not reachable through the REST API.
 */
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { parseUserSearch } from "@/lib/admin/validate.ts";
import { serviceClient } from "@/lib/supabase/admin.ts";

const PER_PAGE = 50;
const ROLE = { user: "—", critic: "კრიტიკოსი", partner: "პარტნიორი" } as const;
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("ka-GE") : "—");

export default function Users({ searchParams }: PageProps<"/admin/users">) {
  return (
    <>
      <h1>მომხმარებლები</h1>
      <Suspense fallback={<p className="adm-muted">იტვირთება…</p>}><List searchParams={searchParams} /></Suspense>
    </>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/admin/users">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const { q, page } = parseUserSearch(sp);
  const { data, error } = await serviceClient().rpc("admin_list_users", { q, lim: PER_PAGE, off: page * PER_PAGE });
  if (error) throw new Error(`users: ${error.code}`);
  const rows = (data ?? []) as { id: string; email: string; created_at: string; last_sign_in_at: string | null; display_name: string | null; role: keyof typeof ROLE; blocked_at: string | null; favorites: number; events: number; has_persona: boolean; total: number }[];
  const total = rows[0]?.total ?? 0;
  const link = (p: number) => `/admin/users?${new URLSearchParams({ ...(q ? { q } : {}), ...(p ? { p: String(p) } : {}) })}`;
  return (
    <>
      {sp.deleted && <p className="adm-ok">ანგარიში წაიშალა.</p>}
      <form className="adm-fs" action="/admin/users" style={{ marginBottom: 14 }}>
        <input name="q" defaultValue={q} placeholder="ელფოსტა ან სახელი" aria-label="ძებნა" maxLength={80} />
        <button type="submit">ძებნა</button>
        <span className="adm-muted">სულ: {total}</span>
      </form>
      {rows.length === 0 ? <p className="adm-muted">{q ? "ვერაფერი მოიძებნა." : "ანგარიში ჯერ არ არის."}</p> : (
        <table className="adm-table">
          <thead><tr><th>ელფოსტა</th><th>სახელი</th><th>როლი</th><th>სტატუსი</th><th>რეგისტრაცია</th><th>ბოლო შესვლა</th><th>♥ / ისტ. / პერს.</th></tr></thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id}>
                <td><Link href={`/admin/users/${u.id}`}><b>{u.email}</b></Link></td>
                <td>{u.display_name ?? "—"}</td>
                <td>{ROLE[u.role]}</td>
                <td>{u.blocked_at ? <span className="adm-err">დაბლოკილი</span> : "აქტიური"}</td>
                <td className="adm-muted">{day(u.created_at)}</td>
                <td className="adm-muted">{day(u.last_sign_in_at)}</td>
                <td className="adm-muted">{u.favorites} / {u.events} / {u.has_persona ? "✓" : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="adm-tabs" style={{ marginTop: 14 }}>
        {page > 0 && <Link href={link(page - 1)}>← წინა</Link>}
        {(page + 1) * PER_PAGE < total && <Link href={link(page + 1)}>შემდეგი →</Link>}
      </p>
    </>
  );
}
