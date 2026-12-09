/**
 * File:        app/admin/(panel)/users/[id]/page.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-09
 * Version:     v1.0 — v12a user detail
 * Description: One account: profile, consent, counts, persona, critic sign-up; role, block/unblock,
 *              data export and deletion (each audited). Admin accounts are read-only here.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { USER_ROLES } from "@/lib/admin/validate.ts";
import { DISHES } from "@/lib/catalog.ts";
import { PERSONAS } from "@/lib/personas.ts";
import type { PersonaId } from "@/lib/quiz.ts";
import { serviceClient } from "@/lib/supabase/admin.ts";
import { deleteUserAccount, setUserBlocked, setUserRole } from "../../../actions.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const ROLE = { user: "ჩვეულებრივი", critic: "კრიტიკოსი", partner: "პარტნიორი" } as const;
const dishName = new Map(DISHES.map((d) => [d.slug, d.name]));
const when = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString("ka-GE") : "—");

export default function UserPage({ params }: PageProps<"/admin/users/[id]">) {
  return (
    <>
      <p><Link href="/admin/users">← მომხმარებლები</Link></p>
      <Suspense fallback={<p className="adm-muted">იტვირთება…</p>}><Detail params={params} /></Suspense>
    </>
  );
}

async function Detail({ params }: { params: PageProps<"/admin/users/[id]">["params"] }) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const db = serviceClient();
  const { data: au, error: auErr } = await db.auth.admin.getUserById(id);
  if (auErr || !au.user) notFound();
  const email = au.user.email ?? "";
  const [profile, isAdmin, consent, favs, events, persona, critic] = await Promise.all([
    db.from("profiles").select("display_name, role, blocked_at, created_at").eq("user_id", id).maybeSingle(),
    db.from("app_admins").select("user_id").eq("user_id", id).maybeSingle(),
    db.from("user_consents").select("granted, updated_at").eq("user_id", id).eq("purpose", "personalization").maybeSingle(),
    db.from("favorites").select("kind", { count: "exact", head: true }).eq("user_id", id),
    db.from("dish_events").select("dish_slug, kind, at", { count: "exact" }).eq("user_id", id).order("at", { ascending: false }).limit(10),
    db.from("persona_results").select("persona, updated_at").eq("user_id", id).maybeSingle(),
    db.from("critic_signups").select("created_at, district").eq("email", email).maybeSingle(),
  ]);
  for (const r of [profile, isAdmin, consent, favs, events, persona, critic]) if (r.error) throw new Error(`user detail: ${r.error.code}`);
  const p = profile.data;
  if (!p) throw new Error("user detail: profile missing");
  const admin = Boolean(isAdmin.data);
  const pers = persona.data ? PERSONAS[persona.data.persona as PersonaId] : null;

  return (
    <>
      <h1>{email}</h1>
      <div className="adm-cards">
        <div className="adm-card"><span>სახელი</span><p>{p.display_name ?? "—"}</p></div>
        <div className="adm-card"><span>როლი</span><p>{admin ? "ადმინი" : ROLE[p.role as keyof typeof ROLE]}</p></div>
        <div className="adm-card"><span>სტატუსი</span><p>{p.blocked_at ? `დაბლოკილი ${when(p.blocked_at)}` : "აქტიური"}</p></div>
        <div className="adm-card"><span>რეგისტრაცია / ბოლო შესვლა</span><p>{when(au.user.created_at)}<br />{when(au.user.last_sign_in_at)}</p></div>
        <div className="adm-card"><span>ისტორიის თანხმობა</span><p>{consent.data?.granted ? `კი (${when(consent.data.updated_at)})` : "არა"}</p></div>
        <div className="adm-card"><span>ფავორიტები / ისტორია</span><p>{favs.count ?? 0} / {events.count ?? 0}</p></div>
        <div className="adm-card"><span>პერსონა</span><p>{pers?.name ?? "—"}</p></div>
        <div className="adm-card"><span>კრიტიკოსის განაცხადი</span><p>{critic.data ? `${when(critic.data.created_at)}${critic.data.district ? ` · ${critic.data.district}` : ""}` : "—"}</p></div>
      </div>

      {(events.data ?? []).length > 0 && (
        <>
          <h2>ბოლო ისტორია</h2>
          <table className="adm-table"><tbody>
            {(events.data ?? []).map((e, i) => <tr key={i}><td>{dishName.get(e.dish_slug) ?? e.dish_slug}</td><td>{e.kind}</td><td className="adm-muted">{when(e.at)}</td></tr>)}
          </tbody></table>
        </>
      )}

      <h2>მართვა</h2>
      {admin ? <p className="adm-muted">ადმინის ანგარიში — აქედან არ იმართება (Supabase → Authentication).</p> : (
        <div style={{ display: "grid", gap: 14 }}>
          <ActionForm action={setUserRole}>
            <input type="hidden" name="user_id" value={id} />
            <select name="role" defaultValue={p.role} aria-label="როლი">{USER_ROLES.map((r) => <option key={r} value={r}>{ROLE[r]}</option>)}</select>
            <button type="submit">როლის შენახვა</button>
          </ActionForm>
          <ActionForm action={setUserBlocked} confirm={p.blocked_at ? "განვბლოკო?" : "დავბლოკო? ვეღარ შევა და ახალს ვეღარაფერს შეინახავს."}>
            <input type="hidden" name="user_id" value={id} />
            <input type="hidden" name="block" value={p.blocked_at ? "0" : "1"} />
            <button type="submit" className={p.blocked_at ? undefined : "adm-danger"}>{p.blocked_at ? "განბლოკვა" : "დაბლოკვა"}</button>
          </ActionForm>
          <p><a href={`/admin/users/${id}/export`} download>მონაცემის ექსპორტი (JSON) ↓</a> <span className="adm-muted">— მომხმარებლის მოთხოვნით</span></p>
          <ActionForm action={deleteUserAccount} confirm={`წავშალო ${email}-ის ანგარიში და ყველა მონაცემი? შეუქცევადია.`}>
            <input type="hidden" name="user_id" value={id} />
            <button type="submit" className="adm-danger">ანგარიშის წაშლა</button>
          </ActionForm>
        </div>
      )}
    </>
  );
}
