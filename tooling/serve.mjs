/* Local preview that applies _headers (CSP included) and /api/ios-status.
   node tooling/serve.mjs [port] [address]  ->  http://localhost:5500
   With the computer's local address, phones on the same Wi-Fi can open the site. */
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), port = +process.argv[2] || 5500, host = process.argv[3] || "127.0.0.1";
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".json": "application/json" };
const rules = []; for (const l of fs.readFileSync(path.join(root, "_headers"), "utf8").split("\n")) { if (!l.trim() || l[0] === "#") continue; if (/^\s/.test(l)) rules.at(-1).h.push(l.trim()); else rules.push({ p: l.trim(), h: [] }); }
// a local copy is a "preview": the delete page gets the preview rule, exactly like on pages.dev
const match = (p, url) => { if (p.startsWith("https://")) { if (!p.includes(":branch")) return false; p = p.replace(/^https:\/\/[^/]+/, ""); } return p.endsWith("*") ? url.startsWith(p.slice(0, -1)) : url === p; };
const { lookup } = await import("../functions/api/ios-status.js"); const { STORE } = await import("../js/store-config.js");
http.createServer(async (q, r) => {
  let u; try { u = path.posix.normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)); } catch { r.statusCode = 400; return r.end("400"); }
  if (host !== "127.0.0.1" && /\/\.|^\/+(tooling|functions)(\/|$)|\.md$/i.test(u)) { r.statusCode = 404; return r.end("404"); } // the site only, not the project
  if (u === "/index.html") { r.writeHead(308, { location: "/" + (q.url.includes("?") ? q.url.slice(q.url.indexOf("?")) : "") }); return r.end(); } // as Cloudflare Pages does
  if (u === "/api/ios-status") { const { failed, ...b } = await lookup(STORE, fetch); r.writeHead(200, { "content-type": "application/json" }); return r.end(JSON.stringify(b)); }
  for (const x of rules) if (match(x.p, u)) for (const h of x.h) h[0] === "!" ? r.removeHeader(h.slice(1).trim()) : r.setHeader(h.slice(0, h.indexOf(":")), h.slice(h.indexOf(":") + 1).trim());
  let f = path.join(root, u.endsWith("/") ? u + "index.html" : u); if (!path.extname(f) && fs.existsSync(f + ".html")) f += ".html";
  if (!f.startsWith(root + path.sep) || /[\\/](\.git|node_modules)([\\/]|$)/.test(f) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end("404"); }
  const t = types[path.extname(f)] || "application/octet-stream"; r.setHeader("content-type", t); let b = fs.readFileSync(f);
  if (/text|xml|json|svg/.test(t) && /gzip/.test(q.headers["accept-encoding"] || "")) { b = zlib.gzipSync(b); r.setHeader("content-encoding", "gzip"); }
  r.end(b);
}).listen(port, host, () => console.log(`http://${host === "127.0.0.1" ? "localhost" : host}:${port}`));
