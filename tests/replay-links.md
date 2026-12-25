# مستند ریپلیها — ساختار لینک، کدک استریم، پخش و دانلود (پراب زندهٔ 2026-12-18)

همهٔ ادعاها با پراب HTTP زنده از طریق پراکسی کلاب‌وب (127.0.0.1:3210) با توکن واقعی
`/root/reprobe/tok_1945367026.json` شاهددار است؛ شاهد اجرایی: `tests/verify_replay_fix.py` (exit 0).

## جدول کلی (endpoint → ساختار لینک → کدک → پخش → دانلود)

| endpoint | ورودی | ساختار لینک استریم | کدک/کانتینر | پخش در وباپ | دانلود در وباپ |
|---|---|---|---|---|---|
| `get_replays` (GET) | `?social_club_id=<id>&page=1&page_size=N` (+ `next_cursor` صفحهٔ بعد) | آیتمها فقط متادیتا؛ لینک استریم اینجا نیست | — | کارت ریپلی → joinReplay | — |
| `get_user_social_clubs` (POST `{user_id}`) | — | `social_clubs[].social_club_id` (رشتهٔ تا ۱۹ رقم!) | — | انتخاب هاوس در صفحهٔ ریپلیها | — |
| `join_replay_channel` (POST `{channel, channel_id, reason:"listen"}`) | `channel` = کد ۸-حرفی (مثل `M4GJ70gW`)؛ شناسهٔ عددی کانال 400 «Invalid channel ID» | **`audio_m3u8_url`** = `https://www.clubhouseapi.com/api/get_replay_playlist?uuid_key=<uuid-v4>` + `primary_speaker_list_url` (speaker_transitions.json امضاشده روی replay-audio.clubhouseapi.com) | HLS v3، قطعههای **MPEG-TS** (~30s، AAC داخل TS) | `/rp/<uuid_key>` → hls.js محلی / سافاری بومی | قطعهبهقطعه از `/ra/…` → Blob TS |
| `get_replay_playlist` (GET، عمومیِ بدون احراز) | `?uuid_key=<uuid>` | پلیلیست m3u8؛ آدرس قطعهها مطلق روی replay-audio.clubhouseapi.com با `Policy/Signature/Key-Pair-Id` امضاشده | — | پراکسی بازنویسی میکند به `/ra/…` | پراکسی همان امضا را پاس میدهد |
| قطعهٔ صدا (GET عمومیِ امضاشده) | مسیر `/<channel_id>/<channel_id>-output<N>.ts?Policy=…` | هر قطعه ~30 ثانیه؛ آخرین قطعه کوتاه | MPEG-TS (H.264/AAC در TS؛ فقط صدا استفاده میشود) | `/ra/…` از پراکسی | دانلود ترتیبی + چسباندن |
| `download_replay_audio` (POST `{channel}`) | — | برای حساب پراب `success:false` با پیام خالی (حق دانلود رسمی ندارد) | — | — | پس دانلود واقعی از مسیر HLS انجام میشود |
| `get_channel_replayers` (GET `?channel=`) | کد کانال | `{user_profiles:[…]}` | — | شیت بازپخشکنندهها | — |

## اعداد شاهد زنده (ریپلی M4GJ70gW از هاوس Jacob Radio📻)

- `get_replays?social_club_id=6544646247699490277` → **199 ریپلی**؛ آیتم: `channel{channel,topic,…}`, `duration_ms`, `speakers[]`, `num_all`, `can_save/can_delete_replay/can_download_full_audio`.
- پلیلیست `/rp/797ba6e6-3eba-4d53-a4bb-c48900730790` → **444 قطعه**، مجموع **13294.2 ثانیه** = دقیقاً `duration_ms=13294229` (3:41:34).
- قطعهٔ نمونه: `/ra/620621465/620621465-output0.ts?Policy=…&Signature=…&Key-Pair-Id=KKL4UYZAMHYKG` — امضای CloudFront داخل خود پلیلیست است؛ **بدون توکن کار میکند** (پراکسی هم بدون احراز پاس میدهد).

## ریشهٔ باگ «ریپلیای برای این هاوس نبود» — پیدا و رفع شد

`replaysScreen` در app.js شناسهٔ هاوس را `Number(selNow.value)` میکرد؛ شناسهٔ هاوس تا ۱۹ رقم است
(مثال واقعی: `6544646247699490277`) و از `Number.MAX_SAFE_INTEGER` بزرگتر است → تبدیل به `6544646247699490240`
→ سرور با آن شناسهٔ خراب **200 با `replays:[]`** میدهد → پیام خالی صادقانهٔ جعلی. رفع: شناسه رشته میماند
(همین کلاس باگ در دو مسیر read صفحهٔ رویدادها هم رفع شد؛ مسیر mutate دست نخورد چون پراب mutate مجاز نبود).
پراب اثبات: همان endpoint با شناسهٔ صحیح → 199 آیتم؛ با شناسهٔ precision-lossy → خالی.

## شیوهٔ پخش و دانلود در کلاب‌وب (پیادهسازی فعلی)

1. **پخش:** `join_replay_channel` → `uuid_key` → `audio.src=/rp/<uuid>` (سافاری بومی) یا hls.js محلی (`static/hls.min.js`، بدون CDN). رسانه از پراکسی خودمان میگذرد (ضدفیلترینگ)؛ CORS لازم نیست چون same-origin.
2. **دانلود (دکمهٔ «دانلود ریپلی» کنار پخش):** پلیلیست از `/rp/<uuid>` واکشی → استخراج مسیرهای `/ra/…` → دانلود ترتیبی همهٔ 444 قطعه → `Blob(video/mp2t)` → فایل `replay-<code>.ts` (در VLC/پلیرهای MPEG-TS پخش میشود). نوار پیشرفت فارسی با شمارش واقعی قطعه («قطعهٔ ۱۰ از ۴۴۴ (۲٪)») + دکمهٔ لغو.
3. `download_replay_audio` رسمی برای این حساب `success:false` میدهد؛ اگر حسابی حق دانلود رسمی داشته باشد، لینک مستقیم میدهد — مسیر فعلی مستقل از آن و همیشه کار میکند.
4. گارد صادقانه: خطای شبکه/رسانه پیام فارسی میگیرد؛ هیچ ریپلی جعلی ساخته نمیشود؛ شناسهها هرگز از `Number()` عبور نمیشوند.

## شاهد مرورگر (playwright — tests/verify_replay_fix.py، exit 0)

- صفحهٔ ریپلیهای هاوس: **199 کارت** رندر شد (اسکرین `static/shots/replay-house-list.png`).
- تب «ریپلیهای هاوس» در clubScreen: **5 کارت** + «همهٔ بازپخشها» (اسکرین `replay-club-tab.png`).
- پخش واقعی: زمان پخش از ۰:۰۰ به **۰:۰۵** رسید (اسکرین `replay-playing.png`).
- دانلود: نوار پیشرفت فارسی «دانلود ریپلی — قطعهٔ ۱۰ از ۴۴۴ (۲٪)» + عرض نوار 2.3٪ واقعی، لغو سبز (اسکرین `replay-download-progress.png`).
- صفر pageerror.

## نکتهٔ عملیاتی برای تستها

توکنهای قدیمی هاردکد در اسکریپتهای قبلی (`ac32aec2…`) منقضیاند — upstream با «Invalid token»/503 جواب میدهد.
همیشه توکن از `/root/reprobe/tok_*.json` خوانده شود؛ با توکن تازه همان endpointها پایدار 200 میدهند.
