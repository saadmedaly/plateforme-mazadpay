/* MazadPay — homepage behaviour. Works without WebGL; the 3D scene is an addition
   that loads after the page is readable. */
import { applyWebsite } from "./website.js?v=cms1";
import { STORE, SCREENSHOTS, playUrl } from "./store-config.js?v=14";
import { SCREENS, drawScreen } from "./screens.js?v=cms1";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, lang = () => window.__lang || "ar";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let scene = null, shown = 0;

/* ---- stores ---- */
function stores() { $$("[data-play]").forEach(a => { a.href = playUrl(); }); }
let iosUrl = "";
function ios() {
  $$("[data-ios]").forEach(a => {
    a.classList.toggle("is-soon", !iosUrl);
    if (iosUrl) { a.href = iosUrl; a.target = "_blank"; a.rel = "noopener"; a.removeAttribute("aria-disabled"); }
    const s = $("small", a), k = iosUrl ? "as_now" : "as_soon"; s.setAttribute("data-i18n", k); s.textContent = window.I18N[lang()][k];
  });
}
async function checkIos() {
  if (!STORE.appleAppId && !STORE.appleBundleId) return;
  try {
    const r = await fetch("/api/ios-status"); if (!r.ok) return; const d = await r.json();
    if (d.available && /^https:\/\/apps\.apple\.com\//.test(d.url)) { iosUrl = d.url; ios(); }
  } catch (e) { /* stays "coming soon" */ }
}

/* ---- words that light up while the sentence is read ---- */
function words() {
  const el = $("[data-words]"); if (!el) return;
  const text = window.I18N[lang()].d_say;
  el.innerHTML = ""; text.split(" ").forEach((w, i) => { if (i) el.append(" "); const s = document.createElement("span"); s.textContent = w; el.append(s); });
  light();
}
function light() {
  const el = $("[data-words]"); if (!el) return; const r = el.getBoundingClientRect(), n = el.children.length;
  const k = (innerHeight * .86 - r.top) / (innerHeight * .42 + r.height * .5);
  [...el.children].forEach((s, i) => s.classList.toggle("on", reduced.matches || k > i / n));
}

/* ---- flat phones: the fallback when there is no 3D ---- */
const flat = () => Promise.all($$("canvas[data-screen]").map(c => drawScreen(c, c.dataset.live != null ? SCREENS[shown] : c.dataset.screen))).catch(() => {});
function fallback() {
  root.classList.remove("has-3d", "wait-3d"); root.classList.add("no-3d");
  const p = $("[data-poster]"); if (p) p.src = "assets/img/hero-" + root.dir + ".webp?v=14";
  flat();
}
function capable() {
  if (reduced.matches) return false;
  const c = navigator.connection; if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ""))) return false;
  try { const g = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: !/[?&]gl=soft/.test(location.search) }); if (!g) return false; const x = g.getExtension("WEBGL_lose_context"); x && x.loseContext(); return true; } catch (e) { return false; }
}
async function draw() {
  const out = [];
  for (const id of SCREENS) { out.push(await drawScreen(document.createElement("canvas"), id)); await new Promise(r => setTimeout(r)); }
  return out;
}
async function start3d() {
  try {
    const [m, canvases] = await Promise.all([import("./scene.js" + new URL(import.meta.url).search), draw()]);
    const at = root.dir;
    scene = await m.createScene({
      canvas: $("#scene"), screens: canvases, rtl: root.dir === "rtl", mark: "assets/img/mark-light.webp?v=14", grip: $(".app__grip"),
      sections: () => $$("[data-stop]").map(el => ({ el, name: el.dataset.stop })),
      onFail: () => { scene = null; fallback(); }
    });
    window.__scene = scene;
    if (at !== root.dir) scene.refresh([], root.dir === "rtl");
    root.classList.remove("wait-3d"); root.classList.add("has-3d");
    const on = $(".cats__row.is-on"); if (on) scene.setCategory(on.dataset.cat);
  } catch (e) { scene = null; fallback(); }
}

/* ---- categories ---- */
function categories() {
  const rows = $$(".cats__row"), box = $("#categories"); let i = 0, touched = false, seen = false;
  const pick = n => { i = n; rows.forEach((r, k) => { r.classList.toggle("is-on", k === n); r.setAttribute("aria-pressed", k === n); }); scene && scene.setCategory(rows[n].dataset.cat); };
  rows.forEach((r, n) => { const f = () => { touched = true; pick(n); }; r.addEventListener("click", f); r.addEventListener("focus", f); r.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") f(); }); });
  // letters carry different blank space on their outer side: cancel it so all names share one edge
  // (read from drawn pixels: Safari reports no side bearing in measureText)
  const edge = () => {
    const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }), rtl = root.dir === "rtl", W = c.width = 240, H = c.height = 300;
    g.font = "700 200px Plex"; g.direction = root.dir; g.textAlign = rtl ? "right" : "left";
    rows.forEach(r => {
      g.clearRect(0, 0, W, H); g.fillText(r.textContent.trim(), rtl ? W - 40 : 40, 210);
      const d = g.getImageData(0, 0, W, H).data; let x = 0, hit = false;
      for (; x < W && !hit; x++) for (let y = 0; y < H && !hit; y++) hit = d[(y * W + (rtl ? W - 1 - x : x)) * 4 + 3] > 127;
      if (hit) r.style.setProperty("--ink", ((x - 1 - 40) / 200).toFixed(4));
    });
  };
  const align = () => Promise.all(rows.map(r => document.fonts.load("700 100px Plex", r.textContent))).then(edge, () => {});
  align(); document.addEventListener("mazadpay:lang", align);
  new IntersectionObserver(e => { seen = e[0].isIntersecting; }, { threshold: .4 }).observe(box);
  setInterval(() => { if (seen && !touched && !document.hidden && !reduced.matches) pick((i + 1) % rows.length); }, 4200);
}

/* ---- steps: each one reached is a strike ---- */
function steps() {
  const list = $$(".steps__item"), title = $("#how h2"); let last = -1;
  return () => {
    const tall = innerWidth / innerHeight < .95, line = innerHeight * (tall ? .84 : .62); let n = -1; list.forEach((s, k) => { const y = s.getBoundingClientRect().top; if (y < line) n = k; s.classList.toggle("is-past", tall && y < innerHeight * .45); });
    title.classList.toggle("is-past", tall && title.getBoundingClientRect().top < innerHeight * .45);
    if (n === last) return; list.forEach((s, k) => s.classList.toggle("is-on", k <= n));
    const r = $("#how").getBoundingClientRect(); if (n > last && n >= 0 && r.bottom > 0 && r.top < innerHeight) scene && scene.strike(); last = n;
  };
}

/* ---- app tabs ---- */
function tabs() {
  const t = $$("[data-tab]"), live = $("canvas[data-live]"), grip = $(".app__grip");
  const pick = n => { shown = n; t.forEach((b, k) => { b.setAttribute("aria-selected", k === n); b.tabIndex = k === n ? 0 : -1; }); scene && scene.pin(n); if (root.classList.contains("no-3d")) drawScreen(live, SCREENS[n]).catch(() => {}); };
  t.forEach((b, n) => { b.addEventListener("click", () => pick(n)); b.addEventListener("keydown", e => { const d = { ArrowDown: 1, ArrowUp: -1, ArrowRight: root.dir === "rtl" ? -1 : 1, ArrowLeft: root.dir === "rtl" ? 1 : -1 }[e.key]; if (!d) return; e.preventDefault(); const k = (n + d + t.length) % t.length; pick(k); t[k].focus(); }); });
  grip.addEventListener("pointerdown", e => scene && scene.grab(e));
  grip.addEventListener("keydown", e => { const d = { ArrowLeft: -.35, ArrowRight: .35 }[e.key]; if (d && scene) { e.preventDefault(); scene.turn(d); } });
}

/* ---- reveal ---- */
function reveal() {
  if (!("IntersectionObserver" in window) || reduced.matches) return;
  root.classList.add("js-rv"); const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" });
  $$(".rv").forEach(e => io.observe(e));
}

function init() {
  stores(); ios(); words(); categories(); tabs(); reveal(); const st = steps();
  let q = false; const onScroll = () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; light(); st(); }); };
  addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll, { passive: true }); onScroll();
  $(".hero").addEventListener("click", e => { if (!e.target.closest("a,button")) scene && scene.strike(); });
  document.addEventListener("mazadpay:lang", () => {
    stores(); ios(); words();
    if (scene) scene.refresh([], root.dir === "rtl"); else if (root.classList.contains("no-3d")) fallback();
  });
  checkIos();
  if (!capable()) return fallback();
  const go = () => (window.requestIdleCallback || (f => setTimeout(f, 200)))(start3d, { timeout: 1500 });
  document.readyState === "complete" ? go() : addEventListener("load", go, { once: true });
}
async function loadWebsite() {
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), attempt ? 3000 : 4500);
    try {
      const response = await fetch("/api/website", { cache: "no-store", signal: controller.signal });
      if (response.ok) return await response.json();
    } catch { /* Retry a temporary connection failure once. */ }
    finally { clearTimeout(timer); }
  }
  return null;
}
loadWebsite()
  .then(data => { if (data) applyWebsite(data, STORE, SCREENSHOTS); })
  .catch(error => console.warn("Website content unavailable", error.name))
  .finally(init);
