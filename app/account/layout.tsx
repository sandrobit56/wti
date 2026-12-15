/**
 * File:        app/account/layout.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-15
 * Version:     v1.2 — the shared footer (Figma 363:2089 etc.); v1.1 — the site's own header pill + tab bar (one navigation everywhere); v1.0 — v12a
 * Description: Shell for /account and /account/login: logo back to the app, noindex.
 *              No session read here (layouts are not a security boundary); each page reads it in <Suspense>.
 */
import type { Metadata } from "next";
import { SiteHeader, SiteTabbar } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import "./account.css";

export const metadata: Metadata = { title: "ანგარიში", robots: { index: false, follow: false } };
export const instant = false;

export default function AccountRoot({ children }: { children: React.ReactNode }) {
  return (
    <div className="acc">
      <SiteHeader page="account" />
      <main className="acc-main">{children}</main>
      <SiteFooter />
      <SiteTabbar page="account" />
    </div>
  );
}
