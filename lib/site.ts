/**
 * File:        lib/site.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-27
 * Version:     2026-12-27: English name, description and hreflang pairs. copy without the wheel (2026-12-18). v1.0
 * Description: The public address of the site — one place to change when the custom
 *              domain is connected (metadata, sitemap, robots all read it).
 */
export const SITE_URL = "https://wti-three.vercel.app";
export const SITE_NAME = "რა ვჭამოთ?";
export const SITE_DESC = "აირჩიე ფილტრები და დააჭირე „მომიტანე“ — კერძს აგირჩევს და გაჩვენებს, სად ჭამო ახლოს ან საიდან შეუკვეთო თბილისში.";

/** The English site (/en). */
export const SITE_NAME_EN = "What to eat?";
export const SITE_DESC_EN = "Set your filters, spin the plate and get one dish, then see where to eat it nearby or order it in Tbilisi.";
/** hreflang pair for a page that exists in both languages. */
export const inBothLanguages = (path: "" | "/privacy") => ({ ka: path || "/", en: `/en${path}`, "x-default": path || "/" });
