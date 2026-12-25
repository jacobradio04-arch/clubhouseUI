#!/usr/bin/env python3
"""اسپلیت app.js به بوتاسترپ + دو چانک lazy (اتاق زنده / پروفایل-تنظیمات) — marker-based."""
import re, sys

SRC = "static/app.js"
text = open(SRC, encoding="utf-8").read()
lines = text.splitlines(keepends=True)
N = len(lines)

def find(pat):
    for i, l in enumerate(lines):
        if pat in l:
            return i  # 0-indexed line of first match
    sys.exit("marker not found: " + pat)

m_room  = find("── اتاق کامل ──")
m_upd   = find("function updateMiniPlayer(")
m_drawU = find("function drawUsers(")
m_med   = find("function mediaSessionArm(")
m_showA = find("function showAudioUnlockBtn(")
m_notif = find("async function notifSettingsScreen(")
m_setRA = find("function setRoomAudioMuted(")
m_teard = find("function teardownRoomAudio(")
m_hook  = find("function hookRemoteAudio(")
m_leave = find("function leaveAudio(")
m_prof  = find("── پروفایل کامل ──")
m_diag  = find("── عیب‌یابی ──")

def take(a, b):  # [a, b) 0-indexed
    return "".join(lines[a:b])

segsA = [(m_room, m_upd), (m_showA, m_notif), (m_setRA, m_teard), (m_hook, m_leave), (m_prof, m_prof)]
chunkA = take(m_room, m_upd) + take(m_drawU, m_med) + take(m_showA, m_notif) + take(m_setRA, m_teard) + take(m_hook, m_leave)
stay   = take(m_upd, m_drawU) + take(m_med, m_showA) + take(m_notif, m_setRA) + take(m_teard, m_hook) + take(m_leave, m_prof)
chunkB = take(m_prof, m_diag)
boot   = take(0, m_room) + take(m_diag, N)

fnre = re.compile(r"^(?:async )?function (\w+)\s*\(", re.M)
namesA = fnre.findall(chunkA)
namesB = fnre.findall(chunkB)
dup = set(namesA) & set(fnre.findall(boot))
assert not dup, f"name collision: {dup}"
print("chunkA fns:", len(namesA), "chunkB fns:", len(namesB))

BUST = 1798000010
hdrA = "/* کلاب‌وب — چانک اتاق زنده (lazy-load: فقط در نخستین ورود به اتاق) */\n"
hdrB = "/* کلاب‌وب — چانک پروفایل/تنظیمات/ریپلی/هاوس (lazy-load: در نخستین ورود به این صفحات) */\n"

shim = f"""
/* ── لود تنبل چانکهای سنگین (app-room / app-profile) — retry + فالبک صادقانه + prefetch پس از لمس ── */
const CH_BUST = {BUST};
window.__chunkDone = {{}};
function __chunkLoad(file) {{
  if (window.__chunkDone[file]) return Promise.resolve();
  window.__chunkQ = window.__chunkQ || {{}};
  if (window.__chunkQ[file]) return window.__chunkQ[file];
  window.__chunkQ[file] = new Promise((res, rej) => {{
    const tryOnce = (att) => {{
      const s = document.createElement("script");
      s.src = file + "?v=" + CH_BUST;
      s.onload = () => {{ window.__chunkDone[file] = true; res(); }};
      s.onerror = () => {{
        s.remove();
        if (att < 2) setTimeout(() => tryOnce(att + 1), 800);
        else {{ delete window.__chunkQ[file]; toast("بارگذاری بخش صفحه ناموفق بود — دوباره تلاش کن"); rej(new Error("chunk " + file)); }}
      }};
      document.head.appendChild(s);
    }};
    tryOnce(1);
  }});
  return window.__chunkQ[file];
}}
window.__loadRoomMod = () => (window.RoomMod ? Promise.resolve() : __chunkLoad("roommod.js").catch((e) => {{ toast("ابزار مدیریت بارگذاری نشد"); throw e; }}));
window.__loadHA = () => (window.HA ? Promise.resolve() : __chunkLoad("house-admin.js").catch((e) => {{ toast("پنل مدیریت هاوس بارگذاری نشد"); throw e; }}));
(function __chunkShims() {{
  const MAP = {{
    "app-room.js": {namesA!r},
    "app-profile.js": {namesB!r}
  }};
  for (const [file, names] of Object.entries(MAP)) {{
    names.forEach((n) => {{
      window[n] = function (...a) {{
        return __chunkLoad(file).then(() => {{
          const f = window[n];
          if (typeof f !== "function") throw new Error("chunk fn missing " + n);
          return f.apply(null, a);
        }});
      }};
    }});
  }}
}})();
/* prefetch صفحهٔ هدف با تاخیر ۳۰۰ms بعد از لمس — فقط واکشی فایل، نه اجرا */
let __pf = false;
function __chunkPrefetch() {{
  if (__pf) return; __pf = true;
  ["app-room.js", "app-profile.js", "roommod.js", "house-admin.js"].forEach((f) => {{
    const l = document.createElement("link");
    l.rel = "prefetch"; l.as = "script"; l.href = f + "?v=" + CH_BUST;
    document.head.appendChild(l);
  }});
}}
["pointerdown", "touchstart"].forEach((ev) => document.addEventListener(ev, () => setTimeout(__chunkPrefetch, 300), {{ once: true, passive: true }}));
"""

part1_lines = lines[:m_room]
new_boot = "".join(part1_lines[:4]) + shim + "".join(part1_lines[4:]) + "\n" + stay + take(m_diag, N)

open(SRC, "w", encoding="utf-8").write(new_boot)
open("static/app-room.js", "w", encoding="utf-8").write(hdrA + chunkA)
open("static/app-profile.js", "w", encoding="utf-8").write(hdrB + chunkB)
print("boot bytes:", len(new_boot), "A:", len(hdrA) + len(chunkA), "B:", len(hdrB) + len(chunkB))
