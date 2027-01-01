/**
 * File:        app/en/layout.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Jarmelishvili
 * Date:        2026-12-27
 * Version:     v1.0
 * Description: The English site. Same components and styles as the Georgian one, with the English
 *              dictionary around them. The root layout owns <html>, so a one-line script sets its
 *              language before the first paint; the wrapper carries lang="en" for readers without JS.
 */
import type { Metadata } from "next";
import { EnProvider } from "@/components/EnProvider";
import { SITE_DESC_EN, SITE_NAME_EN, inBothLanguages } from "@/lib/site.ts";

const TITLE = `${SITE_NAME_EN} Spin and decide`;

export const metadata: Metadata = {
  title: { absolute: TITLE, template: `%s — ${SITE_NAME_EN}` },
  description: SITE_DESC_EN,
  applicationName: SITE_NAME_EN,
  alternates: { canonical: "/en", languages: inBothLanguages("") },
  openGraph: { type: "website", locale: "en_US", siteName: SITE_NAME_EN, url: "/en", title: TITLE, description: SITE_DESC_EN },
  twitter: { card: "summary_large_image", title: SITE_NAME_EN, description: SITE_DESC_EN },
};

export default function EnglishLayout({ children }: LayoutProps<"/en">) {
  return (
    <EnProvider>
      <script dangerouslySetInnerHTML={{ __html: 'document.documentElement.lang="en"' }} />
      <div lang="en" style={{ display: "contents" }}>{children}</div>
    </EnProvider>
  );
}
