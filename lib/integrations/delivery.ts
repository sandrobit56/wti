/**
 * File:        lib/integrations/delivery.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-03
 * Version:     v1.0
 * Description: Delivery platforms behind one interface (ports & adapters).
 *              Today every adapter is a deep link: Wolt, Glovo and Bolt publish APIs only for
 *              their merchants' POS systems (menus, orders), not for consumer apps like ours.
 *              When a partnership gives us an API, only that platform's adapter changes —
 *              callers keep calling deliveryLinks() / the provider registry.
 *              Referral parameters tell a platform the visit came from us (needed for any
 *              revenue share); they carry no personal data — never a user id, never a location.
 */

export type ProviderId = "wolt" | "glovo" | "bolt";

/** What a platform can do for us. Only `deepLink` exists today; the rest arrive with partnerships. */
export type Capabilities = { deepLink: true; menuSearch: boolean; ordering: boolean };

/** Everything a link may depend on. Deliberately no user identity and no coordinates. */
export type DeliveryContext = {
  /** Wolt district slug ("vake"), from the chosen neighbourhood; null = whole city */
  district: string | null;
  /** where in our UI the link sits — for referral stats only */
  surface: "paths" | "result";
};

export interface DeliveryProvider {
  id: ProviderId;
  name: string;
  /** brand dot colour in lists */
  dot: string;
  capabilities: Capabilities;
  /** absolute https URL for this context */
  link(ctx: DeliveryContext): string;
}

export type DeliveryLink = { id: ProviderId; name: string; url: string; dot: string };

const REFERRAL_SOURCE = "ravchamot";

/** Adds referral parameters without touching the platform's own query. */
export function withReferral(url: string, ctx: DeliveryContext): string {
  const u = new URL(url);
  if (u.protocol !== "https:") throw new Error(`delivery link must be https: ${url}`);
  u.searchParams.set("utm_source", REFERRAL_SOURCE);
  u.searchParams.set("utm_medium", "referral");
  u.searchParams.set("utm_campaign", ctx.surface);
  return u.toString();
}

/*
 * Deep-link adapters. Platforms publish no search deep-link format, so each opens the closest
 * page that exists. Wolt district pages verified 2026-11-15: vake, saburtalo, gldani,
 * old-tbilisi, sololaki, chugureti, didube, isani, varketili, nadzaladevi.
 */
const wolt: DeliveryProvider = {
  id: "wolt", name: "Wolt", dot: "#009de0",
  capabilities: { deepLink: true, menuSearch: false, ordering: false },
  link: (ctx) => withReferral(ctx.district ? `https://wolt.com/ka/geo/tbilisi/district/${encodeURIComponent(ctx.district)}` : "https://wolt.com/ka/geo/tbilisi/restaurants", ctx),
};
const glovo: DeliveryProvider = {
  id: "glovo", name: "Glovo", dot: "#ffc244",
  capabilities: { deepLink: true, menuSearch: false, ordering: false },
  link: (ctx) => withReferral("https://glovoapp.com/ge/en/tbilisi/restaurants_1/", ctx),
};
const bolt: DeliveryProvider = {
  id: "bolt", name: "Bolt Food", dot: "#34d186",
  capabilities: { deepLink: true, menuSearch: false, ordering: false },
  link: (ctx) => withReferral("https://bolt.eu/ka-ge/food/", ctx),
};

/** Order = display order. A partner API replaces an entry here; nothing else changes. */
export const PROVIDERS: readonly DeliveryProvider[] = [wolt, glovo, bolt];

export function deliveryLinks(ctx: DeliveryContext): DeliveryLink[] {
  return PROVIDERS.map((p) => ({ id: p.id, name: p.name, url: p.link(ctx), dot: p.dot }));
}
