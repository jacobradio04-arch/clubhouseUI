/* app-dossier.js — کارنامهٔ کاربر (فایبل). صفحهٔ مستقل: داده از GET /dossier/api؛
   نمای کاربر از /api/get_profile با توکن نشست پرشین کلاب؛ دانلود ریپلی از همان رسانهٔ
   پراکسی /rp + ریمکس MP3 سمت سرور /rpmp3 (همان pipeline کلیپسازی/دانلود موجود). */
const uid = (location.pathname.match(/^\/dossier\/(\d+)/) || [])[1] || "";
const token = localStorage.getItem("ch_token") || "";
const $ = (h) => { const d = document.createElement("div"); d.innerHTML = h.trim(); return d.firstChild; };
const fa = (n) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const hms = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return fa(h) + ":" + String(m).padStart(2, "0") + ":" + String(ss).padStart(2, "0"); };
const dt = (t) => { try { return new Date((t || 0) * 1000).toLocaleString("fa-IR", { dateStyle: "short", timeStyle: "short" }); } catch (e) { return ""; } };
let period = "7";

document.getElementById("back").onclick = () => history.back();

async function loadProfile() {
  const box = document.getElementById("who");
  if (!token) { box.innerHTML = `<div class="note">برای دیدن کارنامه اول در پرشین کلاب وارد شو (باز کردن از داخل وباپ).</div>`; return null; }
  try {
    const r = await fetch("/api/get_profile", { method: "POST", headers: { "Content-Type": "application/json", "X-CH-Token": token }, body: JSON.stringify({ user_id: Number(uid) }) });
    const j = await r.json();
    const u = j.user_profile || {};
    const av = u.photo_url ? `<img src="${esc(u.photo_url)}" onerror="this.style.display='none'">` : `<div class="av-ph"></div>`;
    box.innerHTML = `${av}<div><div class="t">${esc(u.name || "کاربر")}</div><div class="s">${esc(u.username || "")}</div></div>`;
    return u;
  } catch (e) { box.innerHTML = `<div class="note">پروفایل بارگذاری نشد</div>`; return null; }
}

const roleFa = { moderator: "مدیر", speaker: "سخنران", audience: "شنونده", listen: "شنوندهٔ وب" };
const evDesc = (e) => {
  const r = e.role ? " — " + (roleFa[e.role] || e.role) : "";
  if (e.type === "join") return { ic: "🚪", tx: "ورود به اتاق" + r };
  if (e.type === "leave") return { ic: "🚪", tx: "خروج از اتاق" + r };
  if (e.type === "role") return { ic: "⭐", tx: "تغییر نقش" + r };
  if (e.type === "mic") return { ic: e.muted ? "🔇" : "🎙️", tx: e.muted ? "میک بسته شد" : "میک باز شد" };
  if (e.type === "listen") return { ic: "👂", tx: "شنیدن وب اتاق" };
  return { ic: "•", tx: e.type };
};

async function load() {
  if (!token || !uid) return;
  const st = document.getElementById("stats"), tl = document.getElementById("timeline"), nowB = document.getElementById("now"), rm = document.getElementById("rooms"), cm = document.getElementById("comments"), rp = document.getElementById("replays");
  st.innerHTML = `<div class="card note">در حال بارگذاری…</div>`;
  let j;
  try {
    const r = await fetch("/dossier/api?user_id=" + encodeURIComponent(uid) + "&period=" + period, { headers: { "X-CH-Token": token } });
    j = await r.json();
  } catch (e) { j = { success: false, error_message: "اتصال برقرار نشد" }; }
  if (!j || j.success === false) { st.innerHTML = `<div class="card note">${esc((j && j.error_message) || "کارنامه بارگذاری نشد")}</div>`; return; }
  const s = j.stats || {};
  st.innerHTML = [
    ["مدت آنلاین", hms(s.online_seconds)], ["اتاقهای رفته", fa(s.rooms_visited || 0)],
    ["زمان استیج", hms(s.stage_seconds)], ["زمان میکباز", hms(s.mic_seconds)],
    ["کامنتها", fa(s.comments || 0)], ["ریپلیهای شنیده‌شده", fa(s.replays_seen || 0)],
  ].map(([l, v]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join("");
  /* وضعیت الان */
  const cur = j.current_room;
  nowB.innerHTML = `<div class="card">${cur ? `<div class="row"><div><div>الان در اتاق <b>${esc(cur.channel)}</b> است</div><div class="l2">از ${dt(cur.since)} · نقش: ${roleFa[cur.role] || esc(cur.role || "—")}</div></div></div>` : `<div class="note">الان در هیچ اتاقی دیده نشده.</div>`}</div>`;
  /* خط زمانی */
  const items = (j.timeline || []);
  tl.innerHTML = items.length ? `<ul class="tl">${items.slice().reverse().map((e) => { const d = evDesc(e); return `<li><span class="ic">${d.ic}</span><span class="tm">${dt(e.t)}</span><span>${esc(d.tx)} · اتاق ${esc(e.ch)}</span></li>`; }).join("")}</ul>` : `<div class="note">هنوز فعالیتی در این دوره ثبت نشده.</div>`;
  /* اتاقها */
  rm.innerHTML = (j.rooms || []).length ? j.rooms.map((r) => `<div class="card"><div class="row"><div><div>اتاق ${esc(r.channel)}</div><div class="l2">اولین: ${dt(r.t_first)} · آخرین: ${dt(r.t_last)} · ${fa(r.visits)} ورود</div></div><span class="pill ${esc(r.role)}">${roleFa[r.role] || "شنونده"}</span></div></div>`).join("") : `<div class="note">اتاقی ثبت نشده.</div>`;
  /* کامنتها */
  cm.innerHTML = (j.comments || []).length ? j.comments.slice().reverse().map((c) => `<div class="card"><div class="row"><div><div>${esc(c.text)}</div><div class="l2">اتاق ${esc(c.ch)}</div></div><span class="l2">${dt(c.t)}</span></div></div>`).join("") : `<div class="note">کامنتی ثبت نشده.</div>`;
  /* ریپلیها + دانلود صوتی از همان pipeline رسانهٔ موجود (/rp → /ra → /rpmp3) */
  rp.innerHTML = (j.replays || []).length ? j.replays.slice().reverse().map((o, i) => `<div class="card"><div class="row"><div><div>${esc(o.title || "ریپلی")}</div><div class="l2">${dt(o.t)} · اتاق ${esc(o.ch)}</div></div>${o.rid ? `<button class="mini" data-dl="${i}">دانلود صوتی</button>` : ""}</div><div class="dl" id="dl-${i}"></div></div>`).join("") : `<div class="note">ریپلیای ثبت نشده.</div>`;
  const replays = (j.replays || []).slice().reverse();
  rp.querySelectorAll("[data-dl]").forEach((b) => { b.onclick = () => downloadReplay(replays[Number(b.dataset.dl)], b); });
}

/* دانلود صوتی ریپلی — همان مسیر رسانهٔ پراکسی خودمان: پلیلیست /rp/<uuid> → قطعههای
   /ra/… → چسباندن → ریمکس MP3 با /rpmp3 (ffmpeg سمت سرور، همان pipeline کلیپسازی) */
async function downloadReplay(o, btn) {
  btn.disabled = true;
  const box = document.getElementById("dl-" + replaysIdx(btn));
  const name = (o.title || "ریپلی").replace(/[\\/:*?"<>|]/g, " ").trim().slice(0, 120);
  try {
    const pl = await fetch("/rp/" + encodeURIComponent(o.rid));
    if (!pl.ok) throw new Error("playlist " + pl.status);
    const urls = (await pl.text()).split("\n").map((l) => l.trim()).filter((l) => l.startsWith("/ra/") || l.startsWith("https://replay-audio.clubhouseapi.com/")).map((l) => l.startsWith("/ra/") ? l : "/ra/" + l.slice("https://replay-audio.clubhouseapi.com/".length));
    if (!urls.length) throw new Error("no segments");
    const chunks = [];
    for (let i = 0; i < urls.length; i++) {
      const rr = await fetch(urls[i]);
      if (!rr.ok) throw new Error("segment " + i);
      chunks.push(await rr.arrayBuffer());
      if (box) box.innerHTML = `<div class="note">قطعهٔ ${fa(i + 1)} از ${fa(urls.length)}…</div>`;
    }
    const tsBlob = new Blob(chunks, { type: "video/mp2t" });
    if (box) box.innerHTML = `<div class="note">در حال تبدیل به MP3…</div>`;
    let blob = null;
    try { const mx = await fetch("/rpmp3?name=" + encodeURIComponent(name), { method: "POST", headers: { "Content-Type": "video/mp2t" }, body: tsBlob }); if (mx.ok) blob = await mx.blob(); } catch (e) {}
    const a = document.createElement("a");
    if (blob && blob.size > 1024) { const u = URL.createObjectURL(blob); a.href = u; a.download = name + ".mp3"; }
    else { const u = URL.createObjectURL(tsBlob); a.href = u; a.download = name + ".ts"; }
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 120000);
    if (box) box.innerHTML = `<div class="note">دانلود کامل شد.</div>`;
  } catch (e) { if (box) box.innerHTML = `<div class="note">دانلود نشد — ${esc(String(e.message || e))}</div>`; }
  btn.disabled = false;
}
function replaysIdx(btn) { return btn.getAttribute("data-dl"); }

document.querySelectorAll("#period button").forEach((b) => { b.onclick = () => { document.querySelectorAll("#period button").forEach((x) => x.classList.remove("on")); b.classList.add("on"); period = b.dataset.p; load(); }; });

loadProfile().then(load);
