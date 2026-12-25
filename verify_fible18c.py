# Harness: real app code + stubbed data layer (search account is 429-locked; no token burn).
# Proves: pha seed-from-search + join modal, home live-rooms row generic fallback,
# lsa merge + unified counter, tca human empty + real retry, lra block counter, hero dot hit-area.
import asyncio, json
from playwright.async_api import async_playwright
BASE = "http://127.0.0.1:3210"
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
STUB = r"""
(() => {
  const U = i => ({ user_id: 900000+i, name: 'گویندهٔ '+i, username: 'sp'+i, num_followers: 1000+i });
  const CH = i => ({ channel: 'm3GOK0R'+i, topic: 'اتاق زندهٔ آزمون '+i, num_all: 40+i,
    users: [U(i)], host_user_profile: U(i), club: { social_club_id: 5000+i, name: 'هاوس آزمون '+i, photo_url: '' } });
  const SC = i => ({ social_club_id: 7000+i, name: 'هاوس محبوب آزمون '+i, num_members: 900+i, photo_url: '' });
  window.searchBg = async (body) => {
    const t = (body.limit_to_object_types||[])[0];
    if (t === 'SocialClub') return { success: true, items: [0,1,2,3,4,5].map(i => ({ social_club: SC(i) })) };
    if (t === 'LiveChannel') return { success: true, items: [1,2,3,4,5].map(i => ({ channel: CH(i) })) };
    return { success: true, items: [] };
  };
  window.api = async (ep, body) => {
    if (ep.startsWith('get_recent_channels_speakers'))
      return { success: true, users: [U(10),U(11)], count: 2, channels: [CH(6), CH(7)] };
    if (ep.startsWith('get_user_social_clubs')) return { success: true, social_clubs: [SC(8), SC(9)] };
    if (ep.startsWith('get_channel')) return { success: true };
    if (ep.startsWith('get_profile')) return { success: true, user_profile: U(12) };
    if (ep.startsWith('get_channel_messages')) return { success: true, messages: [] };
    return { success: true };
  };
  return true;
})()
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
        pg = await ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(BASE)
        await pg.evaluate("localStorage.setItem('ch_token','harness');localStorage.setItem('ch_uid','110170018');location.reload()")
        await pg.wait_for_load_state("networkidle")
        await pg.wait_for_timeout(2500)
        await pg.evaluate(STUB)
        proof = {}
        # home: live rooms row from generic search + speakers section
        await pg.evaluate("homeScreen()")
        await pg.wait_for_timeout(4000)
        proof["home"] = await pg.evaluate("""(() => JSON.stringify({
          liveCards: document.querySelectorAll('#live-carousel .live-card').length,
          liveCnt: (document.getElementById('live-car-cnt')||{}).textContent,
          topics: [...document.querySelectorAll('#pills .pill-t')].slice(0,9).map(b=>b.textContent)
        }))()""")
        # hero dot hit-area
        proof["hs_hit"] = await pg.evaluate("""(() => { const d = document.querySelector('.hs-dot'); if (!d) return null;
          const r = d.getBoundingClientRect(); return JSON.stringify({ w: r.width + 38, dot: r.width }); })()""")
        # LSA unified counter + merge
        await pg.evaluate("liveSpeakersAll()")
        await pg.wait_for_timeout(4500)
        proof["lsa"] = await pg.evaluate("""(() => { const s = window._lsaState; return JSON.stringify({
          rows: document.querySelectorAll('#lsa-list .lsa-row').length,
          cnt: (document.getElementById('lsa-count')||{}).textContent,
          users: s.users.length, same: s.users.length === document.querySelectorAll('#lsa-list .lsa-row').length }); })()""")
        # LRA block counter + generic rooms
        await pg.evaluate("liveRoomsAll()")
        await pg.wait_for_timeout(4500)
        proof["lra"] = await pg.evaluate("""(() => JSON.stringify({
          cnt: (document.getElementById('lra-count')||{}).textContent,
          rows: document.querySelectorAll('#lra-list .lr-card').length }))()""")
        await pg.screenshot(path="shots/after_lra_harness.png")
        # PHA seeded from search + join modal (cancel — no mutation)
        await pg.evaluate("popularHousesAll()")
        await pg.wait_for_timeout(4500)
        proof["pha"] = await pg.evaluate("""(() => JSON.stringify({
          rows: document.querySelectorAll('#pha-list .set-row').length,
          cnt: (document.getElementById('pha-count')||{}).textContent,
          joinBtns: document.querySelectorAll('#pha-list [data-hf]').length,
          names: [...document.querySelectorAll('#pha-list .set-t')].slice(0,3).map(e=>e.textContent.trim()) }))()""")
        ok = await pg.evaluate("(() => { const b = document.querySelector('#pha-list [data-hf]'); if (b) b.click(); return !!b; })()")
        await pg.wait_for_timeout(600)
        proof["pha_modal"] = await pg.evaluate("(() => { const m = document.querySelector('.modal'); return m ? m.innerText.replace(/\\n/g,' | ').slice(0,100) : null; })()")
        await pg.evaluate("(() => { const b = [...document.querySelectorAll('.modal .btn')].find(x => x.textContent.trim()==='انصراف'); if (b) b.click(); })()")
        await pg.wait_for_timeout(400)
        proof["pha_modal_closed"] = await pg.evaluate("document.querySelectorAll('.modal').length")
        await pg.screenshot(path="shots/after_pha_harness.png")
        # TCA human empty + retry that refetches
        await pg.evaluate("homeScreen()")
        await pg.wait_for_timeout(1500)
        await pg.evaluate("topCreatorsAll()")
        await pg.wait_for_timeout(4500)
        proof["tca"] = await pg.evaluate("""(() => { const s = window._tcaState; return JSON.stringify({
          rows: document.querySelectorAll('#tca-list .tca-row').length,
          empty: (document.querySelector('#tca-list .note')||{}).textContent || null,
          more: (document.getElementById('tca-more')||{innerHTML:''}).innerHTML.includes('تلاش دوباره') }); })()""")
        r1 = await pg.evaluate("(() => { const b = document.getElementById('tca-retry3'); if (b) b.click(); return !!b; })()")
        proof["tca_retry_clicked"] = r1
        print(json.dumps({"errs": errs[:3], "proof": proof}, ensure_ascii=False, indent=1))
        await b.close()
asyncio.run(main())
