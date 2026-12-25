/**
 * clubweb-mirror — ورکر معکوس پراکسی ضدفیلتر (لایهٔ ۱)
 * درخواست را بدون هیچ دستکاری محتوا به بکاند اصلی (تونل کلادفلر) میفرستد؛
 * اگر بکاند اصلی جواب نداد، به سرور تهران (لایهٔ ۴) میرود.
 * CORS باز (Access-Control-Allow-Origin: *) + هدرهای تشخیصی.
 */
const ORIGINS = ["https://clubweb.cv", "http://188.213.198.222:3210"];

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-CH-Token, X-CH-UID, Authorization",
  "Access-Control-Max-Age": "86400",
};

function cleanHeaders(h) {
  const out = new Headers();
  for (const [k, v] of h.entries()) {
    const lk = k.toLowerCase();
    if (["host", "cf-connecting-ip", "cf-ipcountry", "cf-ray", "cf-visitor", "x-forwarded-for", "x-forwarded-proto", "cdn-loop", "cf-worker", "cf-ew-preview-server", "x-real-ip", "accept-encoding"].includes(lk)) continue;
    out.set(k, v);
  }
  return out;
}

export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }
    const url = new URL(request.url);
    const errors = [];
    for (const origin of ORIGINS) {
      try {
        const t0 = Date.now();
        const upstream = await fetch(origin + url.pathname + url.search, {
          method: request.method,
          headers: cleanHeaders(request.headers),
          body: (request.method !== "GET" && request.method !== "HEAD") ? await request.arrayBuffer() : undefined,
          redirect: "follow",
        });
        const headers = new Headers(upstream.headers);
        Object.entries(CORS).forEach(([k, v]) => headers.set(k, v));
        headers.set("X-Mirror-Backend", origin);
        headers.set("X-Mirror-Latency", String(Date.now() - t0));
        headers.set("Server-Timing", `origin;desc="${origin}"`);
        return new Response(upstream.body, { status: upstream.status, headers });
      } catch (e) {
        errors.push(origin + ": " + (e && e.message ? e.message : String(e)));
      }
    }
    return new Response(JSON.stringify({ success: false, mirror: true, errors }), {
      status: 502,
      headers: { "Content-Type": "application/json; charset=utf-8", ...CORS },
    });
  },
};
