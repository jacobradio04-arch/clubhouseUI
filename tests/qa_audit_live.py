#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""حسابرسی جهانی کیفیت — پاس زنده با توکن واقعی. ۳۹۰px + دسکتاپ، دو تم.
خروجی: tests/qa-live-results.json — فقط اندازهگیری، بدون mutate."""
import asyncio, json, re, time
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
TOK = json.load(open("/root/reprobe/tok_2024096698.json"))
UID = str(TOK["user_id"]); TOKEN = TOK["auth_token"]
OUT = "/root/clubweb-study/snap16b/ch-web/tests/qa-live-results.json"
SHOTS = "/root/clubweb-study/snap16b/ch-web/static/shots"
import os; os.makedirs(SHOTS, exist_ok=True)

SCREENS = [
    ("home", "homeScreen()"),
    ("search", "searchCatScreen('people')"),
    ("profile", "profileScreen(%s)" % UID),
    ("settings", "settingsScreen()"),
    ("notifications", "notificationsScreen()"),
    ("chats", "chatsScreen()"),
]
# house/room بعدا جدا (نیاز به شناسه واقعی)

JS_AUDIT = r"""
(() => {
  const res = {small: [], horiz: false, contrast: [], deadBtns: [], unlabeled: [], emoji: []};
  const vw = document.documentElement.clientWidth;
  res.horiz = document.documentElement.scrollWidth > vw + 2;
  // touch targets
  const els = document.querySelectorAll('button, [role=button], .row, .card, a, input, .chip, .snap-chip, [onclick], .icon-btn');
  const seen = new Set();
  els.forEach(el => {
    if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const aria = el.getAttribute('aria-label') || el.getAttribute('title') || (el.textContent || '').trim();
    // ناحیهٔ ضربهٔ نامرئی (::before/::after با inset منفی) = هدف لمس واقعی ≥۴۴
    let hit = {w: r.width, h: r.height};
    for (const p of ['::before','::after']) {
      try { const ps = getComputedStyle(el, p);
        if (ps && ps.content && ps.content !== 'none' && ps.position === 'absolute' && /-\d/.test(ps.top + ps.right + ps.bottom + ps.left)) {
          const t = parseFloat(ps.top)||0, b = parseFloat(ps.bottom)||0, l = parseFloat(ps.left)||0, rt = parseFloat(ps.right)||0;
          hit = {w: r.width - l - rt, h: r.height - t - b};
        }
      } catch(e){}
    }
    if (hit.h >= 44) return;
    const key = (el.tagName + '|' + el.className.toString().slice(0,40) + '|' + (aria||'').slice(0,20));
    if (r.height < 44 && !seen.has(key)) {
      seen.add(key);
      // skip pure text spans inside larger targets
      const pc = el.closest('button, [role=button], [onclick]');
      if (pc && pc !== el && pc.getBoundingClientRect().height >= 44) return;
      res.small.push({tag: el.tagName, cls: el.className.toString().slice(0,60), h: Math.round(r.height), w: Math.round(r.width), label: (aria||'').slice(0,40)});
    }
    if (el.hasAttribute('onclick')) {
      const fn = el.getAttribute('onclick').trim();
      const m = fn.match(/^([A-Za-z_$][\w$]*)\s*\(/);
      if (m) { try { if (typeof window[m[1]] === 'undefined' && typeof eval('window.'+m[1]) === 'undefined') {} } catch(e){} }
    }
    if ((aria||'').length === 0 && el.tagName === 'BUTTON') res.unlabeled.push(el.className.toString().slice(0,50));
    const t = (el.textContent || '');
    const em = t.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2705}\u{274C}\u{2B50}]/u);
    if (em && el.tagName === 'BUTTON') res.emoji.push(el.className.toString().slice(0,40) + ' ' + em[0]);
  });
  // contrast: text nodes with computed color vs effective bg (simple AA pass)
  function lum(c){const m=c.match(/\d+(\.\d+)?/g).map(Number);const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2]);}
  function bgOf(el){let n=el;while(n){const b=getComputedStyle(n).backgroundColor;if(b&&!b.includes('rgba(0, 0, 0, 0)')&&b!=='transparent')return b;n=n.parentElement;}return 'rgb(255,255,255)';}
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const cseen = new Set();
  let node;
  while ((node = walker.nextNode())) {
    const t = node.textContent.trim();
    if (!t || t.length < 3) continue;
    const el = node.parentElement; if (!el) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility==='hidden' || cs.display==='none' || parseFloat(cs.opacity)<0.5) continue;
    const bg = bgOf(el);
    try {
      const l1 = lum(cs.color), l2 = lum(bg);
      const ratio = (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);
      if (ratio < 4.0 && cs.fontSize.replace('px','')*1 < 24) {
        const key = cs.color+'|'+bg;
        if (!cseen.has(key)) { cseen.add(key); res.contrast.push({color: cs.color, bg, ratio: Math.round(ratio*100)/100, text: t.slice(0,30), cls: el.className.toString().slice(0,40)}); }
      }
    } catch(e){}
  }
  return res;
})()
"""

findings = []
def fin(sev, screen, item, detail):
    findings.append({"sev": sev, "screen": screen, "item": item, "detail": str(detail)[:300]})
    print(f"{sev} [{screen}] {item} — {str(detail)[:160]}")

async def audit_view(pw, w, h, theme):
    browser = await pw.chromium.launch(executable_path=EXE, headless=True)
    ctx = await browser.new_context(viewport={"width": w, "height": h}, locale="fa-IR")
    page = await ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)[:200]))
    page.on("console", lambda m: errors.append("console:" + m.text[:200]) if m.type == "error" else None)
    await page.goto(BASE + "/")
    await page.evaluate(f'localStorage.setItem("ch_token", {json.dumps(TOKEN)}); localStorage.setItem("ch_uid", {json.dumps(UID)}); localStorage.setItem("ch_theme", "{theme}");')
    t0 = time.time()
    await page.reload(wait_until="load")
    load_ms = int((time.time() - t0) * 1000)
    await page.wait_for_timeout(4500)
    vp = f"{w}x{h}-{theme}"
    for name, call in SCREENS:
        try:
            await page.evaluate(call)
            await page.wait_for_timeout(3500)
            res = await page.evaluate(JS_AUDIT)
            await page.screenshot(path=f"{SHOTS}/qa-{vp}-{name}.png")
            if res["horiz"] and w == 390:
                fin("مهم", name, "اسکرول افقی در ۳۹۰px", res["horiz"])
            if len(res["small"]) > 3:
                fin("مهم", name, f"اهداف لمسی زیر ۴۴px: {len(res['small'])}", json.dumps(res["small"][:6], ensure_ascii=False))
            if len(res["contrast"]) > 0:
                fin("مهم", name, f"کنتراست ضعیف: {len(res['contrast'])}", json.dumps(res["contrast"][:5], ensure_ascii=False))
            if res["emoji"]:
                fin("مهم", name, "ایموجی در UI", json.dumps(res["emoji"][:4], ensure_ascii=False))
            for e in errors[:3]:
                fin("بحران", name, "خطای JS", e)
            errors.clear()
        except Exception as e:
            fin("بحران", name, "خروج از صفحه ناموفق", repr(e)[:200])
    fin("جزئی", "boot", f"لود اولیه {load_ms}ms", f"{w}x{h} {theme}")
    await browser.close()
    return load_ms

async def main():
    async with async_playwright() as pw:
        loads = []
        for w, h, th in [(390, 844, "light"), (390, 844, "dark"), (1280, 800, "light")]:
            loads.append(await audit_view(pw, w, h, th))
        json.dump({"findings": findings, "loads": loads}, open(OUT, "w"), ensure_ascii=False, indent=1)
    print("DONE loads:", loads)

asyncio.run(main())
