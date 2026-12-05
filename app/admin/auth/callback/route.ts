/**
 * File:        app/admin/auth/callback/route.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.0
 * Description: The magic link lands here with ?code= (PKCE). We exchange it for a
 *              session cookie and send the admin to /admin, where requireAdmin()
 *              decides access. Redirects only to our own paths (no open redirect).
 */
import { NextResponse, type NextRequest } from "next/server";
import { authClient } from "@/lib/supabase/server.ts";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const to = (path: string) => NextResponse.redirect(new URL(path, request.nextUrl.origin));
  if (!code) return to("/admin/login?error=1");
  const supabase = await authClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  return error ? to("/admin/login?error=1") : to("/admin");
}
