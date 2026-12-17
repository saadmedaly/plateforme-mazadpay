import test from "node:test";
import assert from "node:assert/strict";
import { onRequestGet } from "../functions/api/website.js";
import { applyWebsite } from "../js/website.js";

test("website content relay", async t => {
  const get = (query = "") => onRequestGet({ request: new Request("https://mazadpay.com/api/website" + query), env: {} });
  const image = "https://example.org/app-content/12345678-1234-1234-1234-123456789012.webp";
  const data = { h_sub:{ar:"جديد"}, "screen.home":{url:image} };
  t.mock.method(globalThis, "fetch", async url => {
    if (url === image) return new Response("sample", {headers:{"Content-Type":"image/webp"}});
    assert.equal(String(url), "https://mazadpay-re73.onrender.com/v1/api/website");
    return Response.json({data});
  });
  assert.deepEqual(await (await get()).json(), {h_sub:data.h_sub,"screen.home":true});
  assert.equal((await get("?screen=home")).headers.get("Content-Type"),"image/webp");
  assert.equal((await get("?screen=missing")).status,404);
  data["screen.home"].url="https://example.org/private/file";
  assert.equal((await get("?screen=home")).status,404);
  globalThis.fetch.mock.mockImplementation(async()=>{throw Error()});
  assert.equal((await get()).status,503);
});

test("translations, screen selection, category alignment and store fallback", () => {
  const rows = ["cars","phones","land"].map(cat => ({dataset:{cat}, classList:{toggle(){}}, setAttribute(){}}));
  const lead = {dataset:{i18n:"h_sub"},children:[]};
  let visible, change;
  globalThis.window = {__lang:"ar"};
  globalThis.document = {
    querySelectorAll: q => q === ".cats__row" ? rows : q === "[data-i18n]" ? [lead] : [],
    querySelector: q => q === ".cats__list" ? {replaceChildren(...items){visible=items}} : null,
    addEventListener: (_,fn)=>{change=fn}
  };
  const store = {googlePlayPackage:"original"}, screens = {home:"home.webp"};
  applyWebsite({h_sub:{ar:"نص",fr:"Bonjour",en:"Hello"},play:{value:"https://example.org"},
    "screen.home":true, categories:{items:["phones","land","cars"].map(id=>({id,enabled:id!=="land"}))}},store,screens);
  assert.deepEqual(visible,[rows[1],rows[0]]);
  assert.equal(lead.textContent,"نص");
  window.__lang="fr"; change(); assert.equal(lead.textContent,"Bonjour");
  window.__lang="en"; change(); assert.equal(lead.textContent,"Hello");
  assert.equal(screens.home,"/api/website?screen=home");
  assert.equal(store.googlePlayPackage,"original");
});
