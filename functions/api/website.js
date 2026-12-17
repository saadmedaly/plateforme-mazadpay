// Same-origin public content. No cookies, request headers or arbitrary upstream URLs.
const screens = ["home", "hilux", "iphone", "create", "deposit"];
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const production = ["mazadpay.com", "www.mazadpay.com"].includes(url.hostname);
  const origin = env.WEBSITE_API_ORIGIN || (production
    ? "https://mazadpay-re73.onrender.com" : "https://mazadpay-validation-backend.onrender.com");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const result = await fetch(new URL("/v1/api/website", origin).href, {
      redirect: "manual", signal: controller.signal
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
      const image = await fetch(src, { redirect: "manual", signal: controller.signal });
      const type = image.headers.get("Content-Type");
      if (!image.ok || !/^image\/(png|jpeg|webp)$/i.test(type)) throw Error();
      return new Response(image.body, { headers: {
        "Content-Type": type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"
      } });
    }
    for (const key of screens) {
      const field = "screen." + key;
      if (data[field]?.url) data[field] = true;
    }
    return Response.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.warn("Website content unavailable", error.name);
    return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  } finally {
    clearTimeout(timer);
  }
}
