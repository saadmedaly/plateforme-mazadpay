// Same-origin public content. No cookies, request headers or arbitrary upstream URLs.
const screens = ["home", "hilux", "iphone", "create", "deposit"];
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const production = ["mazadpay.com", "www.mazadpay.com"].includes(url.hostname);
  const origin = env.WEBSITE_API_ORIGIN || (production
    ? "https://mazadpay-re73.onrender.com" : "https://mazadpay-validation-backend.onrender.com");
  try {
    const result = await fetch(new URL("/v1/api/website", origin), {
      redirect: "error", signal: AbortSignal.timeout(3200)
    });
    if (!result.ok) throw Error();
    const { data } = await result.json();
    if (!data || Array.isArray(data) || typeof data !== "object") throw Error();
    const id = url.searchParams.get("screen");
    if (id !== null) {
      // Go has already restricted URLs to the configured public media bucket.
      const src = screens.includes(id) && data["screen." + id]?.url;
      if (!src || !/^https:\/\/[^/?#@]+\/(?:[^?#]*\/)?app-content\/[a-f0-9-]{36}\.(webp|png|jpe?g)$/i.test(src))
        return new Response(null, { status: 404 });
      const image = await fetch(src, { redirect: "error", signal: AbortSignal.timeout(4500) });
      const type = image.headers.get("Content-Type");
      if (!image.ok || !/^image\/(png|jpeg|webp)$/i.test(type)) throw Error();
      return new Response(image.body, { headers: {
        "Content-Type": type, "Cache-Control": "public, max-age=60", "X-Content-Type-Options": "nosniff"
      } });
    }
    for (const key of screens) {
      const field = "screen." + key;
      if (data[field]?.url) data[field] = true;
    }
    return Response.json(data, { headers: { "Cache-Control": "public, max-age=30" } });
  } catch {
    return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
