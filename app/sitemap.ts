/**
 * File:        app/sitemap.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-27
 * Version:     v1.1 — the English pages, each pair linked by hreflang. v1.0
 * Description: sitemap.xml — the two public pages in both languages.
 */
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site.ts";

export default function sitemap(): MetadataRoute.Sitemap {
  const pair = (path: string) => ({ languages: { ka: `${SITE_URL}${path}`, en: `${SITE_URL}/en${path}` } });
  return ["", "/en"].flatMap((lang) => [
    { url: `${SITE_URL}${lang}`, changeFrequency: "weekly" as const, priority: 1, alternates: pair("") },
    { url: `${SITE_URL}${lang}/privacy`, changeFrequency: "yearly" as const, priority: 0.3, alternates: pair("/privacy") },
  ]);
}
