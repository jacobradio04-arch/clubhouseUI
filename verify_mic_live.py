#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""اثبات فعالسازی میک برای شنونده در اتاق لایو (فرمان مالک + وضعیت همیشه واضح).
هدلس روی وباپ واقعی با موک آگورا — شواهد واقعی: setClientRole("host")، publish میک،
پیل هدر «میکروفون: باز/بسته»، دکمهٔ داک دوحالته، نشانگر کارت خودم، ✋ دستها، توستها."""
import asyncio, json, glob
from playwright.async_api import async_playwright

OUT = {"checks": [], "screenshot": ""}
def ck(name, ok, detail=""):
    OUT["checks"].append({"name": name, "ok": bool(ok), "detail": detail})
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail else ""))

MOCK = r'''
window.__agoraCalls = [];
const fakeTrack = () => ({
  _enabled: true, trackId: "mic-mock", _lvl: 0,
  setEnabled: async (e) => { fakeTrack._enabled = e; },
  getVolumeLevel: () => (window.__micVol || 0),
  close: () => {}, getMediaStreamTrack: () => ({}),
});
window.__micTrackState = fakeTrack;
window.AgoraRTC = {
  VERSION: "mock-4.20.0",
  createClient: () => {
    const cli = {
      connectionState: "DISCONNECTED", remoteUsers: [], _published: [],
      setClientRole: async (r) => { window.__agoraCalls.push(["role", r]); cli._role = r; },
      join: async () => { cli.connectionState = "CONNECTED"; window.__agoraCalls.push(["join"]); return 1; },
      leave: async () => { cli.connectionState = "DISCONNECTED"; },
      publish: async (ts) => { window.__agoraCalls.push(["publish", ts.length]); cli._published.push(...ts); },
      unpublish: async (ts) => { window.__agoraCalls.push(["unpublish", ts.length]); cli._published = cli._published.filter(t => !ts.includes(t)); },
      subscribe: async () => {}, enableAudioVolumeIndicator: () => {}, on: () => {},
    };
    return cli;
  },
  createMicrophoneAudioTrack: async () => { window.__agoraCalls.push(["createMic"]); return window.__micTrackState(); },
};
'''

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        pg = await b.new_page()
        await pg.add_init_script(MOCK)
        toks = sorted(glob.glob('/root/reprobe/tok_*.json'))
        tok = json.load(open(toks[-1])) if toks else {}
        token = tok.get('auth_token') or tok.get('token') or (list(tok.values())[0] if tok else "")
        await pg.goto('http://127.0.0.1:3210/?v=1798500132', wait_until='load')
        await pg.wait_for_timeout(1500)
        if token:
            await pg.evaluate("t => localStorage.setItem('ch_token', t)", token)
        await pg.evaluate('''async () => {
          await (window.__chunkLoad ? __chunkLoad("app-room.js") : Promise.resolve());
          /* صحنهٔ حداقلی اتاق: داک + گرید کاربران + هدر */
          document.body.insertAdjacentHTML('beforeend', `<div class="topbar" id="tb-x"><span>اتاق</span></div>
            <div class="room-dock" id="dock"></div><div class="grid" id="speakers"></div><div class="grid" id="listeners"></div>
            <div class="room-stat" id="room-stat"><span id="rs-tx"></span></div>`);
          S.uid = 777; S.me = { user_id: 777, name: "من" };
          S.roomCode = "testroom"; S.roomChannelId = "c1";
          S._isSpeaker = false; S._micPublished = false; S._micMuted = false; S._audioMuted = false;
          S.users = []; S.isRoomMod = true; S.roomCreatorId = 1;
        }''')
        # ۱) شنونده بدون دعوت: دکمهٔ میک در داک نیست
        r = await pg.evaluate('''() => ({ mic: !!document.getElementById("b-mic"), dock: !!document.getElementById("dock") })''')
        ck("شنوندهٔ بدون دعوت: دکمهٔ میک در داک ندارد", not r["mic"])
        # ۲) ارتقا: ensureMicDockBtn + promoteMicToHost با موک آگورا (کلاینت وصل مثل joinAudio واقعی)
        r = await pg.evaluate('''async () => {
          S.agora = window.AgoraRTC.createClient();
          S.agora.connectionState = "CONNECTED";
          S._isSpeaker = true; /* شنونده دعوتشده — نقش اتاق گوینده شده */
          window.__agoraCalls = [];
          ensureMicDockBtn();
          const b0 = document.getElementById("b-mic");
          const pre = { exists: !!b0, cls: b0.className, lbl: b0.querySelector(".rd-l").textContent };
          const ok = await promoteMicToHost();
          return { ok, pre, calls: window.__agoraCalls, pub: S._micPublished, pill: (document.getElementById("mic-pill")||{}).textContent,
                   bcls: document.getElementById("b-mic").className, blbl: document.getElementById("b-mic").querySelector(".rd-l").textContent,
                   stat: document.getElementById("rs-tx").textContent };
        }''')
        ck("دکمهٔ میک تازه با حالت «میک بسته» (قرمز) ساخته شد", r["pre"]["exists"] and "rd-mic-off" in r["pre"]["cls"] and r["pre"]["lbl"] == "میک بسته", r["pre"])
        ck("promoteMicToHost: setClientRole(\"host\") روی آگورا", ["role", "host"] in r["calls"], r["calls"])
        ck("promoteMicToHost: createMicrophoneAudioTrack + publish میک", ["createMic"] in r["calls"] and ["publish", 1] in r["calls"])
        ck("پیل هدر: «میکروفون: باز»", r["pill"] == "میکروفون: باز", r["pill"])
        ck("دکمهٔ داک حالت باز (سبز + موج)", "rd-mic-on" in r["bcls"] and r["blbl"] == "میک باز", r["bcls"])
        ck("نوار وضعیت: میکروفون باز", "میکروفون: باز" in r["stat"], r["stat"])
        # ۳) نشانگر میک باز روی کارت خود کاربر در صحنه
        r = await pg.evaluate('''() => {
          S.users = [{ user_id: 777, name: "من", is_speaker: true }];
          S._usersSig = null; drawUsers();
          const card = document.querySelector('.user[data-uid="777"]');
          return { card: !!card, micOn: !!card.querySelector(".umic-self-on") };
        }''')
        ck("کارت خود کاربر: نشانگر میکباز سبز", r["card"] and r["micOn"])
        # ۴) خاموش/روشن میک + توست فارسی
        r = await pg.evaluate('''async () => {
          const t0 = [];
          const _t = window.toast; window.toast = (m) => { t0.push(m); _t(m); };
          await setMicMuted(true);
          const off = { pill: (document.getElementById("mic-pill")||{}).textContent, cls: document.getElementById("b-mic").className,
                        card: !!document.querySelector('.user[data-uid="777"] .umic-self-off'), stat: document.getElementById("rs-tx").textContent, t: t0.slice() };
          await setMicMuted(false);
          const on = { pill: (document.getElementById("mic-pill")||{}).textContent, cls: document.getElementById("b-mic").className,
                       card: !!document.querySelector('.user[data-uid="777"] .umic-self-on'), t: t0.slice() };
          window.toast = _t;
          return { off, on };
        }''')
        ck("میک خاموش: پیل «میکروفون: بسته» + دکمهٔ قرمز خطخورده", r["off"]["pill"] == "میکروفون: بسته" and "rd-mic-off" in r["off"]["cls"], r["off"])
        ck("میک خاموش: نشانگر میکبسته روی کارت خودم", r["off"]["card"])
        ck("میک خاموش: توست «میک بسته شد»", "میک بسته شد" in r["off"]["t"], r["off"]["t"])
        ck("میک خاموش: نوار وضعیت «میکروفون: بسته»", "میکروفون: بسته" in r["off"]["stat"], r["off"]["stat"])
        ck("میک روشن دوباره: پیل باز + توست «میک باز شد»", r["on"]["pill"] == "میکروفون: باز" and "میک باز شد" in r["on"]["t"], r["on"])
        # ۵) دست بلند کردن: ✋ روی کارت (مدیر میبیند) + پنل دستها
        r = await pg.evaluate('''() => {
          S.users = [{ user_id: 888, name: "دستزن", is_speaker: false }, { user_id: 777, name: "من", is_speaker: true }];
          S._handsLast = { code: "testroom", list: [{ user_id: 888 }, { user_id: 777 }] };
          S._usersSig = null; drawUsers();
          return { h888: !!document.querySelector('.user[data-uid="888"] .uhand'), h777: !!document.querySelector('.user[data-uid="777"] .uhand') };
        }''')
        ck("نشانهٔ ✋ روی کارت کاربر دستبلند (مدیر میبیند)", r["h888"] and r["h777"], r)
        # ۶) مسیر پذیرش دعوت واقعی: شیت قبول/رد → become_speaker + promote
        r = await pg.evaluate('''async () => {
          S._isSpeaker = false; S._micPublished = false; window.__agoraCalls = [];
          window.api = async (ep, body) => ({ success: true });
          S._usersSig = null; drawUsers();
          inviteSpeakerSheet("testroom");
          document.getElementById("iv-acc").click();
          await new Promise(res => setTimeout(res, 400));
          return { acc: S._isSpeaker, pub: S._micPublished, calls: window.__agoraCalls,
                   pill: (document.getElementById("mic-pill")||{}).textContent,
                   micBtn: !!document.getElementById("b-mic"),
                   sheetClosed: !document.getElementById("iv-speaker") };
        }''')
        ck("پذیرش دعوت: become_speaker → نقش آگورا host", ["role", "host"] in r["calls"], r["calls"])
        ck("پذیرش دعوت: میک منتشر شد", ["publish", 1] in r["calls"] and r["pub"])
        ck("پذیرش دعوت: پیل «میکروفون: باز» + دکمهٔ میک در داک", r["pill"] == "میکروفون: باز" and r["micBtn"], r["pill"])
        # ۶ب) اندازگر صدای خودم زیر داک: ۳۰ دندانه سبز با ولوم لحظهای / قرمز ثابت وقتی میک بسته — روی رندر واقعی drawRoom
        r = await pg.evaluate('''async () => {
          window.__micVol = 0.8;
          window.api = async (ep, body) => ({ success: true, users: [{ user_id: 777, name: "من", is_speaker: true }], channel: { channel_id: "c1", users: [{ user_id: 777, name: "من", is_speaker: true }], topic: "اتاق تست" } });
          await drawRoom({ channel_id: "c1", users: [{ user_id: 777, name: "من", is_speaker: true }], topic: "اتاق تست" }, null, { user_profile_id: 777, user_capabilities: {} });
          await new Promise(res => setTimeout(res, 1000));
          window.__micVol = 0.8;
          ensureMicMeter();
          const m = document.getElementById("mic-meter");
          const bars = m ? m.childElementCount : 0;
          await new Promise(res => setTimeout(res, 150));
          const micBtn2 = document.getElementById("b-mic");
          const on = { offCls: m.classList.contains("mm-off"), h: bars ? m.children[0].style.height : "",
                       micBtnExists: !!micBtn2, micBtnOn: micBtn2 ? micBtn2.classList.contains("rd-mic-on") : false };
          await setMicMuted(true);
          await new Promise(res => setTimeout(res, 150));
          const off = { offCls: m.classList.contains("mm-off"), h: m.children[0].style.height };
          await setMicMuted(false);
          const muteBtn = document.getElementById("b-mute");
          const speakerIcon = !!(muteBtn && muteBtn.innerHTML.includes("M4 9v6h4l5 4V5L8 9H4z"));
          const micSlash = !!(micBtn2 && micBtn2.querySelector(".mp-slash"));
          return { bars, on, off, speakerIcon, micSlash };
        }''')
        ck("رندر واقعی اتاق: دکمهٔ میک در داک (گوینده)", r["on"]["micBtnExists"])
        ck("دکمهٔ میک حالت باز (سبز + موج)", r["on"]["micBtnOn"] and r["micSlash"])
        ck("اندازگر صدا: ۳۰ دندانه زیر داک", r["bars"] == 30, r["bars"])
        ck("میک باز: اندازگر سبز با موج (ارتفاع لحظهای)", not r["on"]["offCls"] and r["on"]["h"] not in ("", "3px"), r["on"])
        ck("میک بسته: اندازگر قرمز ثابت", r["off"]["offCls"] and r["off"]["h"] == "3px", r["off"])
        ck("دکمهٔ «صدا» آیکن اسپیکر دارد (متمایز از میک)", r["speakerIcon"])
        # ۶ج) نشانگر میک همهٔ سخنرانان صحنه (سبز باز / قرمز خطخورده)
        r = await pg.evaluate('''() => {
          S.users = [{ user_id: 777, name: "من", is_speaker: true }, { user_id: 999, name: "بیصدا", is_speaker: true, is_muted: true }];
          S._usersSig = null; drawUsers();
          return { sp777: !!document.querySelector('.user[data-uid="777"] .umic-on'), sp999off: !!document.querySelector('.user[data-uid="999"] .umic-off') };
        }''')
        ck("سخنران صحنه: نشانگر میکباز سبز", r["sp777"])
        ck("سخنران بیصدا: نشانگر میکبسته قرمز", r["sp999off"])
        # ۷) دموشن: پایین آوردن از صحنه → میک تخلیه (مسیر واقعی detect در refreshRoomInner با موک get_channel)
        await pg.evaluate('''async () => {
          window.__agoraCalls = [];
          /* دموشن از مسیر واقعی: detect در refreshRoomInner — با موک get_channel */
          window.api = async (ep, body) => {
            if (String(ep).startsWith("get_channel")) return { channel: { users: [{ user_id: 777, name: "من" }] } };
            return { success: true };
          };
          S._isSpeaker = true; S._micPublished = true;
          await refreshRoomInner();
          return { sp: S._isSpeaker, pub: S._micPublished, calls: window.__agoraCalls,
                   pill: !!document.getElementById("mic-pill"),
                   micBtn: !!document.getElementById("b-mic") };
        }''')
        r = await pg.evaluate('''() => ({ sp: S._isSpeaker, pub: S._micPublished, calls: window.__agoraCalls, pill: !!document.getElementById("mic-pill"), micBtn: !!document.getElementById("b-mic") })''')
        ck("پایین آوردن از صحنه: unpublish میک + حذف دکمه/پیل", r["sp"] == False and r["pub"] == False and ["unpublish", 1] in r["calls"] and not r["pill"] and not r["micBtn"], r)
        await pg.screenshot(path="/root/ch-web-live/shots/mic-speaker-activation.png", full_page=False)
        OUT["screenshot"] = "shots/mic-speaker-activation.png"
        await b.close()

asyncio.run(main())
n_ok = sum(1 for c in OUT["checks"] if c["ok"])
print(json.dumps({"ok": n_ok, "total": len(OUT["checks"])}, ensure_ascii=False))
json.dump(OUT, open("/root/ch-web-live/verify_mic_live.json", "w"), ensure_ascii=False, indent=1)
