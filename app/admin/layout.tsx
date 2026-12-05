/**
 * File:        app/admin/layout.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.0 — Admin v1 root: styles + noindex
 * Description: Shared by /admin/login and the (panel) pages. No session read here.
 *              noindex: search engines must never list admin pages.
 */
import type { Metadata } from "next";
import "./admin.css";

export const metadata: Metadata = { title: "ადმინი", robots: { index: false, follow: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className="adm">{children}</div>;
}
