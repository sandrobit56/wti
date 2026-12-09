/**
 * File:        app/admin/(panel)/users/[id]/export/route.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-09
 * Version:     v1.0 — v12a
 * Description: Admin-side "export this person's data" (for a request that came by e-mail).
 *              requireAdmin() first; the export itself is audited.
 */
import { audit, requireAdmin } from "@/lib/admin/auth.ts";
import { exportAccount } from "@/lib/account/export.ts";
import { serviceClient } from "@/lib/supabase/admin.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function GET(_: Request, ctx: RouteContext<"/admin/users/[id]/export">) {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  if (!UUID.test(id)) return Response.json({ error: "bad id" }, { status: 400 });
  const db = serviceClient();
  const { data, error } = await db.auth.admin.getUserById(id);
  if (error || !data.user) return Response.json({ error: "not found" }, { status: 404 });
  const body = await exportAccount(db, id, data.user.email ?? "");
  await audit(admin, "user.export", `user:${id}`, {});
  return new Response(JSON.stringify(body, null, 2), {
    headers: { "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="user-${id.slice(0, 8)}.json"`, "cache-control": "no-store" },
  });
}
