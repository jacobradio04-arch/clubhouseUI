/* تست ضدبمباران: api()/throttledFetch/getProfileCached واقعیِ استخراجشده از app.js در برابر پراکسی واقعی */
const fs = require("fs");
const src = fs.readFileSync("/root/work/ch-web/static/app.js", "utf8");
const start = src.indexOf("/* ── لایهٔ ضدبمباران");
const end = src.indexOf("const $ = html =>");
const layer = src.slice(start, end);
const tok = fs.readFileSync("/tmp/ch_agent_token", "utf8").trim();
const uid = fs.readFileSync("/tmp/ch_agent_uid", "utf8").trim();
const did = fs.readFileSync("/tmp/ch_agent_did", "utf8").trim();
const shim = `
const S = { token: ${JSON.stringify(tok)}, uid: ${JSON.stringify(uid)}, deviceId: ${JSON.stringify(did)} };
function toast(m){ }
function toFaDigits(x){ return String(x).replace(/[0-9]/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]); }
`;
eval(shim + layer);

const UPB = "http://127.0.0.1:3210";
const realFetch = global.fetch;
let inFlight = 0, peak = 0, fetchCount = 0;
global.fetch = async (url, opt) => {
  const real = url.startsWith("http") ? url : UPB + url;
  fetchCount++; inFlight++; peak = Math.max(peak, inFlight);
  try {
    const r = await realFetch(real, opt);
    return { status: r.status, headers: { get: h => r.headers.get(h) }, json: async () => { const t = await r.text(); try { return JSON.parse(t); } catch { return {}; } } };
  } finally { inFlight--; }
};

const diagLines = async () => JSON.parse(await (await realFetch(UPB + "/diag")).text());
const countProf = lines => lines.filter(l => / (GET|POST) get_profile/.test(l)).length;

(async () => {
  let d = await diagLines(); const base = countProf(d);

  // ۱) single-flight: ۸۰ فراخوانی همزمان get_profile برای یک user_id
  await Promise.all(Array.from({ length: 80 }, () => api("get_profile", { user_id: 3 }).catch(() => ({}))));
  await new Promise(r => setTimeout(r, 900));
  d = await diagLines();
  console.log("TEST1 single-flight (80 همزمان، یک uid): get_profile شبکه =", countProf(d) - base, "(باید 1)");

  // ۲) TTL: دوباره ۸۰ فراخوانی — از کش
  fetchCount = 0;
  await Promise.all(Array.from({ length: 80 }, () => api("get_profile", { user_id: 3 }).catch(() => ({}))));
  await new Promise(r => setTimeout(r, 400));
  console.log("TEST2 TTL: fetch جدید =", fetchCount, "(باید 0)");

  // ۳) throttle: ۶۰ کاربر متمایز
  peak = 0; fetchCount = 0;
  const t0 = Date.now();
  await Promise.all(Array.from({ length: 60 }, (_, i) => api("get_profile", { user_id: 9000000 + i }).catch(() => ({}))));
  await new Promise(r => setTimeout(r, 500));
  console.log("TEST3 throttle (60 uid متمایز): peak همزمانی =", peak, "(باید ≤6)، درخواستها =", fetchCount, "زمان =", Date.now() - t0, "ms");

  // ۴) اتاق واقعی: پرجمعیتترین اتاق زنده از فید (get_feed_v3)؛ دو رندر متوالی گرید با getProfileCached
  const fd = await api("get_feed_v3", { next_cursor: "", insert_fresh_content: true, topic_key: "for_you" });
  const chans = (fd.items || []).map(it => it.channel).filter(c => c && c.channel);
  let best = null;
  for (const c of chans) {
    const g = await api("join_channel", { channel: c.channel, attribute_to_client_apps: "false" }).catch(() => ({}));
    const u = g.users || (g.channel && g.channel.users) || [];
    await api("leave_channel", { channel: c.channel }).catch(() => ({}));
    if (!best || u.length > best.n) best = { n: u.length, ch: c.channel, u };
  }
  console.log("اتاق انتخابی:", best && best.ch, "members =", best && best.n);
  if (best && best.n) {
    d = await diagLines(); const a = countProf(d);
    peak = 0; fetchCount = 0;
    await Promise.all(best.u.map(u => api("get_profile", { user_id: u.user_id }).catch(() => ({}))));
    await Promise.all(best.u.map(u => api("get_profile", { user_id: u.user_id }).catch(() => ({}))));
    await new Promise(r => setTimeout(r, 1200));
    d = await diagLines(); const b = countProf(d);
    console.log("TEST4 رندر اتاق دوباره: members =", best.n, "get_profile شبکه =", b - a, "(باید = تعداد اعضای یکتا؛ رندر دوم 0)، peak =", peak, "(≤6)");
  }
  process.exit(0);
})().catch(e => { console.error("FAIL", e); process.exit(1); });
