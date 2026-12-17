/* Cloudflare Pages Function — GET /api/ios-status
   Asks Apple's public lookup service whether the MazadPay iOS app is published.
   Answers { available: boolean, url: string|null }. Any failure means "not yet",
   so the site keeps showing "coming soon" and never a broken link.
   Runs within the free Workers allowance; the answer is cached for one hour. */
import { STORE } from "../../js/store-config.js";

const reply = (body, maxAge) => new Response(JSON.stringify(body), {
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=" + maxAge,
    "X-Content-Type-Options": "nosniff"
  }
});

export async function lookup(store, fetcher) {
  const byId = /^\d+$/.test(store.appleAppId);
  if (!byId && !store.appleBundleId) return { available: false, url: null };
  const query = byId ? "id=" + store.appleAppId : "bundleId=" + encodeURIComponent(store.appleBundleId);
  let failed = false;
  for (const country of store.appleCountries) {
    try {
      const r = await fetcher("https://itunes.apple.com/lookup?" + query + "&entity=software&country=" + country);
      if (!r.ok) { failed = true; continue; }
      const data = await r.json();
      const app = (data.results || []).find(a =>
        byId ? String(a.trackId) === store.appleAppId : a.bundleId === store.appleBundleId);
      if (app && /^https:\/\/apps\.apple\.com\//.test(app.trackViewUrl || "")) {
        return { available: true, url: app.trackViewUrl };
      }
    } catch (e) { failed = true; }
  }
  return { available: false, url: null, failed };
}

export async function onRequestGet({ request, waitUntil }) {
  const key = new Request(new URL("/api/ios-status", request.url));
  const hit = await caches.default.match(key);
  if (hit) return hit;
  const { failed, ...body } = await lookup(STORE, fetch);
  const res = reply(body, failed ? 60 : 3600);
  waitUntil(caches.default.put(key, res.clone()));
  return res;
}
