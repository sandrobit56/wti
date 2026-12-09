/**
 * File:        proxy.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-09
 * Version:     v1.1 — also refreshes the session on /account (v12a user accounts); v1.0 — /admin
 * Description: Next 16 Proxy (was middleware.ts). Runs ONLY on /admin and /account — the
 *              wheel itself stays untouched. It refreshes the auth token
 *              cookie (Server Components can't write cookies). It does NOT decide
 *              access: every admin page and action calls requireAdmin() itself.
 */
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return response;   // pages fail fast with a clear error via lib/supabase/env.ts

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  // Do not run code between createServerClient and getClaims() (Supabase SSR rule).
  await supabase.auth.getClaims();
  return response;
}

export const config = { matcher: ["/admin/:path*", "/account/:path*"] };
