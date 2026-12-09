/**
 * File:        app/admin/(panel)/layout.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.0 — Admin v1 panel chrome (menu + sign-out)
 * Description: Static chrome only (no session read here — Next docs: layouts are not
 *              a security boundary and a session read would block the segment).
 *              Each page checks requireAdmin() inside its own <Suspense>.
 */

import Link from "next/link";
import { signOut } from "../actions.ts";

export const instant = false;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="adm-top">
        <b>რა ვჭამოთ? · ადმინი</b>
        <nav className="adm-nav" aria-label="ადმინის მენიუ">
          <Link href="/admin">მიმოხილვა</Link>
          <Link href="/admin/reports">რეპორტები</Link>
          <Link href="/admin/users">მომხმარებლები</Link>
          <Link href="/admin/critics">კრიტიკოსები</Link>
          <Link href="/admin/venues">ადგილები</Link>
          <Link href="/admin/audit">ჟურნალი</Link>
          <Link href="/admin/account">ანგარიში</Link>
          <a href="/" target="_blank" rel="noreferrer">საიტი ↗</a>
        </nav>
        <form action={signOut}><button className="adm-ghost" type="submit">გასვლა</button></form>
      </header>
      <main className="adm-main">{children}</main>
    </>
  );
}
