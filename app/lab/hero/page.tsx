/**
 * File:        app/lab/hero/page.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-17
 * Version:     0.2 — with the real site header and tab bar, so the nav can be judged in place
 * Description: Review page for the hero concept that would replace the wheel. Not linked from the
 *              site and not indexed; it is deleted when the concept moves into the real hero.
 */
import type { Metadata } from "next";
import { HeroFieldClient } from "@/components/HeroFieldClient";
import { SiteHeader, SiteTabbar } from "@/components/SiteNav";

export const metadata: Metadata = { title: "ჰიროს ლაბორატორია", robots: { index: false, follow: false } };

export default function HeroLab() {
  return (
    <>
      <SiteHeader />
      <main><HeroFieldClient /></main>
      <SiteTabbar />
    </>
  );
}
