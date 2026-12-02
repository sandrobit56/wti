import { test } from "node:test";
import assert from "node:assert/strict";
import { deliveryLinks, PROVIDERS, withReferral } from "./delivery.ts";

test("deliveryLinks: one https link per provider, district only where Wolt supports it", () => {
  const links = deliveryLinks({ district: "vake", surface: "paths" });
  assert.deepEqual(links.map((l) => l.id), ["wolt", "glovo", "bolt"]);
  assert.match(links[0].url, /^https:\/\/wolt\.com\/ka\/geo\/tbilisi\/district\/vake\?/);
  for (const l of links) assert.equal(new URL(l.url).protocol, "https:");
  assert.match(deliveryLinks({ district: null, surface: "result" })[0].url, /\/tbilisi\/restaurants\?/);
});

test("referral parameters: source + surface only — no identity, no location", () => {
  const u = new URL(deliveryLinks({ district: "vake", surface: "result" })[1].url);
  assert.deepEqual([...u.searchParams.keys()].sort(), ["utm_campaign", "utm_medium", "utm_source"]);
  assert.equal(u.searchParams.get("utm_campaign"), "result");
  assert.throws(() => withReferral("http://example.com", { district: null, surface: "paths" }), /https/);
});

test("capabilities: today every provider is deep-link only", () => {
  for (const p of PROVIDERS) assert.deepEqual(p.capabilities, { deepLink: true, menuSearch: false, ordering: false });
});

test("a district slug cannot break out of the path", () => {
  const url = deliveryLinks({ district: "../../evil?x=1", surface: "paths" })[0].url;
  assert.match(url, /\/district\/\.\.%2F\.\.%2Fevil%3Fx%3D1\?/);
});
