/**
 * File:        lib/supabase/server.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.0
 * Description: Supabase client bound to the visitor's auth cookies (Server Components,
 *              Server Actions, Route Handlers). Uses the publishable key, so it can
 *              only do what the signed-in user may do — for auth, not for data.
 *              Pattern from Supabase's Next.js SSR guide: getAll/setAll only.
 */
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "./env.ts";

export async function authClient() {
  const store = await cookies();
  return createServerClient(env("SUPABASE_URL"), env("SUPABASE_PUBLISHABLE_KEY"), {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        // Server Components can't write cookies; proxy.ts refreshes the session instead.
        try { for (const { name, value, options } of list) store.set(name, value, options); } catch { /* read-only render */ }
      },
    },
  });
}
