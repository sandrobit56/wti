/**
 * File:        app/lab/hero/page.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-16
 * Version:     0.1 — lab only
 * Description: Review page for the hero concept that would replace the wheel. Not linked from the
 *              site and not indexed; it is deleted when the concept moves into the real hero.
 */
import type { Metadata } from "next";
import { HeroFieldClient } from "@/components/HeroFieldClient";

export const metadata: Metadata = { title: "ჰიროს ლაბორატორია", robots: { index: false, follow: false } };

export default function HeroLab() {
  return <main><HeroFieldClient /></main>;
}
