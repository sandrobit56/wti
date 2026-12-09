/**
 * File:        app/account/export/route.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-09
 * Version:     v1.0 — v12a
 * Description: GET → the signed-in user's data as a JSON download. Read through the user's own
 *              client, so RLS limits it to their rows; never cached.
 */
import { currentUser } from "@/lib/account/session.ts";
import { exportAccount } from "@/lib/account/export.ts";
import { authClient } from "@/lib/supabase/server.ts";

export async function GET() {
  const u = await currentUser();
  if (!u) return Response.json({ error: "sign in" }, { status: 401 });
  const body = await exportAccount(await authClient(), u.id, u.email);
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="ravchamot-${new Date().toISOString().slice(0, 10)}.json"`,
      "cache-control": "no-store",
    },
  });
}
