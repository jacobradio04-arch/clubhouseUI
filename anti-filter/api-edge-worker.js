/** ch-api-edge — پاس‌خام API کلابهاوس از ادج کلادفلر (برای لایهٔ تهران که SNI-block است) */
const UP = "https://www.clubhouseapi.com";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};
function clean(h) {
  const out = new Headers();
  for (const [k, v] of h.entries()) {
    if (["host", "cf-connecting-ip", "cf-ipcountry", "cf-ray", "cf-visitor", "x-forwarded-for", "x-forwarded-proto", "cdn-loop", "cf-worker", "accept-encoding"].includes(k.toLowerCase())) continue;
    out.set(k, v);
  }
  return out;
}
export default {
  async fetch(request) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    const url = new URL(request.url);
    const upstream = await fetch(UP + url.pathname + url.search, {
      method: request.method,
      headers: clean(request.headers),
      body: request.method !== "GET" && request.method !== "HEAD" ? await request.arrayBuffer() : undefined,
    });
    const headers = new Headers(upstream.headers);
    Object.entries(CORS).forEach(([k, v]) => headers.set(k, v));
    headers.set("Access-Control-Expose-Headers", "*");
    return new Response(upstream.body, { status: upstream.status, headers });
  },
};
