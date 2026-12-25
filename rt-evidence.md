# اثبات لایهٔ realtime (PubNub) — کلاب‌وب — ۱۴۰۵/۰۹/۲۸

## جدول کانال → رویداد → اتصال UI → اثبات

| کانال PubNub | رویداد (decode طبق مرجع h1/lessons-for-agent2) | اتصال UI | اثبات |
|---|---|---|---|
| `user.{uid}` | رویداد حساب/اعلان (friend، activity) | بج زنگ فوری `notifSetBadge(+1)` بدون polling | هدلس: `Realtime.debugInject('notification')` → بج ساخته شد، صفر درخواست /api |
| `channel.{cid}` | `text_message` | فید کامنت اتاق (`loadLiveComments`) + شیت چت (`loadMessages`) بدون رفرش ۳/۴ ثانیهای | هدلس: `debugInject('message')` → مسیر رویداد→UI، صفر درخواست /api (`api_calls_during_message_event: 0`) |
| `channel.{cid}` | `channel_reaction`/emoji | `spawnFloatReaction(emoji)` لحظهای | هدلس: `debugInject('reaction')` → بدون خطا |
| `channel.{cid}` | `join_channel/leave_channel/hand_raised/channel_update/invite/uninvite/mute` | `refreshRoom()` درجا (جای رفرش ۵ ثانیهای) | کد + گیت `Realtime.isLive()` روی تایمر ۵ ثانیهای |
| `channel_user.{cid}.{uid}` | رویدادهای شخصی داخل اتاق (مثل بکچنل/تارگتشده) | همان هندلرهای بالا (کانال subscribe میشود) | در `Realtime.joinRoom` هر سه کانال یکجا subscribe میشوند |

## وضعیت واقعی اتصال (صداقت — پراب زندهٔ ۱۴۰۵/۰۹/۲۸)
- کلیدها از مراجع: `sub-c-a4abea84-9ca3-11ea-8e71-f2b83ac9263d` / `pub-c-6878d382-5ae6-4494-9099-f930f938868b`، origin `clubhouse.pubnub.com` با فالبک `ps.pndsn.com`.
- **Access Manager (PAM) کانالها را قفل کرده**: subscribe همهٔ سه کانال با `auth`=`auth_token` (توکن تازهٔ همان روز) و `auth`=`session_id`، روی هر دو origin، بدون auth، و همچنین channel تازهjoinشده → همه **403 Forbidden** (دو اجرای مستقل). publish هم 403. هیچ endpoint گرانت PAM در مراجع ثبت نشده.
- در نتیجه در محصول فعلی: subscribe واقعاً تلاش میشود → PNAccessDeniedCategory → وضعیت صادقانهٔ `denied` + دات «polling» + یک توست diag («اتصال لحظهای برقرار نشد… تا اطلاع بعدی با polling») → فالبک کامل به polling فعلی (صفر رگرسیون: تایمرهای ۳/۴/۵/۶۰ ثانیهای سرِ کارشان هستند مگر realtime واقعاً live شود).
- وقتی گرانت PAM پیدا شود، فقط `Realtime.setAuth(token)` قبل از connect کافی است — بقیهٔ مسیر (subscribe سهگانه، decode، UI، قطع polling) آماده و تستشده است.

## اندازهگیری هدلس (playwright، سرور 3210)
- SDK PubNub از CDN lazy-load شد (`sdk_loaded: true`، مثل الگوی hls — خارج از boot).
- `Realtime.state()` = `denied`؛ `stats.lastError` = «دسترسی Access Manager رد شد (PAM)».
- دات وضعیت: متن «polling»، کلاس `rt-state off` (هیچوقت «لحظهای» جعلی نشان نمیدهد).
- توست diag صادقانه ثبت شد (اجرای اول): «اتصال لحظهای برقرار نشد … — تا اطلاع بعدی با polling همان بهروزرسانیها میرسد».
- رویداد → UI با صفر درخواست API: `message_event_no_api: true`، `api_calls_during_message_event: 0`.
- بوت صفحهٔ لاگین بدون uid: لایه صادقانه در `init` میماند و subscribe نمیزند؛ صفر pageerror؛ صفر درخواست اضافه.

## گیتها
- `node --check app.js` و `node --check realtime.js` ✓
- curl 200 برای `/`، `/app.js`، `/realtime.js` ✓
- `tests/regress-all.py` → **14/14 سبز، exit 0** ✓
- bust: 1797831900 → **1797832200** (صعودی، در index.html یکدست) ✓
- اسکرین: static/shots/rt-final.png و rt-proof-home.png ✓
