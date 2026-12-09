/**
 * File:        app/account/layout.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-09
 * Version:     v1.0 — v12a
 * Description: Shell for /account and /account/login: logo back to the app, noindex.
 *              No session read here (layouts are not a security boundary); each page reads it in <Suspense>.
 */
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import "./account.css";

export const metadata: Metadata = { title: "ანგარიში", robots: { index: false, follow: false } };
export const instant = false;

export default function AccountRoot({ children }: { children: React.ReactNode }) {
  return (
    <div className="acc">
      <header className="acc-top">
        <Link href="/" className="acc-logo" aria-label="მთავარზე"><Image src="/logo.svg" alt="" width={44} height={40} /><span>რა ვჭამოთ?</span></Link>
        <Link href="/" className="acc-back">← ბორბალზე</Link>
      </header>
      <main className="acc-main">{children}</main>
    </div>
  );
}
