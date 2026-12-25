# تطبیق با گیت فعلی وباپ (کلابوب) — چه داریم / چه جا مانده / کلیدها

گیت بررسی‌شده: `/root/clubweb-study/snap16b/ch-web` — `server.py` (پروکسی عمومی `/api/*` به `www.clubhouseapi.com/api/` + روت‌های `/stt/*`, `/debate/*`, `/resolve?`, `/auth/*`) و `static/` (app.js, app-room.js, app-profile.js, house-admin.js, realtime.js).

## جدول اصلی

| # | یافتهٔ REA | وضعیت وباپ | اقدام پیشنهادی |
|---|---|---|---|
| ۱ | Agora `938de3…` (سه‌منبعی تأیید) | ✅ داریم (app-room.js:1127) + probe-and-fallback | هیچ |
| ۲ | کلید دوم Agora — وباپ از `37b8f159…` fallback می‌کند؛ این کلید در هیچ منبعی به‌عنوان Agora تأیید نشد (حدس Clubdeck؛ در وب رسمی دیده نمی‌شود) | ⚠️ مشکوک | افزودن `3489b00d5d104a45a00513316a32d3e4` (ست وب) به زنجیرهٔ fallback؛ سنجه: `onUserJoined` بعد ~۳s |
| ۳ | PubNub sub-c/pub-c a4abea84/6878d382 | ✅ داریم (realtime.js:11-12) | هیچ؛ publish تا گرانت PAM مصرفی |
| ۴ | PubNub origin جدید `clubhouse.pubnubapi.com` (وب رسمی)؛ کلاب‌دک قدیمی `clubhouse.pubnub.com` | ✅ داریم با دامنهٔ قدیمی | تغییر origin به pubnubapi.com (کوچک، بی‌ریسک) |
| ۵ | **سه‌گانهٔ web_listener** مخصوص وب: `web_listener_join/<code>/` + `web_listener_active_ping/` + `web_listener_leave/` (با `session_id`) | ❌ نداریم — با join_channel عادی وصل می‌شویم | پورت به app-room.js: درگاه شنوندهٔ وب رسمی؛ ping با session_id سبک‌تر است و ریسک throttling اتاق را کم می‌کند |
| ۶ | reCAPTCHA site key `6Lf8IJcs…` + جریان مهمان (`guest_join_channel` … با `recaptcha_token`) | ❌ نداریم | اولویت پایین — recaptcha به دامنهٔ ثبت‌شده گره خورده؛ فقط مستند |
| ۷ | `get_edge_stories` (وب) | ❌ نداریم | تست با توکن؛ اگر ۲۰۰ شد → تب استوری |
| ۸ | `get_friend_zone_match` (`FOF`) | ❌ نداریم | تست |
| ۹ | `complete_flash_call_auth` + `call_phone_number_auth` (APK — تحویل OTP با فلش‌کال/تماس) | ⚠️ فقط call_phone_number_auth داریم | flash_call را به فرم لاگین اضافه کن (مسیر بی‌SMS سوم) |
| ۱۰ | هدرهای کامل APK: `CH-DeviceMfr`, `CH-DeviceModel`, `CH-Keyboards`, `CH-Session-Id`, `CH-Storefront-Country-Code` | ⚠️ پروکسی ما فقط هدرهای پایهٔ CH را می‌فرستد | افزودن به interceptor سرور (شبیه‌سازی دقیق‌تر اپ رسمی) |
| ۱۱ | مکانیسم refresh توکن: Clubdeck `refresh_token`+`renewToken` تایمری؛ وب = کوکی سشن بدون refresh_token | ⚠️ ما توکن ذخیره‌شده را تا ۴۰۱ نگه می‌داریم | تشخیص ۴۰۱ → logout/re-login (الگوی فعلی درست است)؛ refresh endpoint مستقل پیدا نشد |
| ۱۲ | اندپوینت‌های مدیریتی هاوس Clubdeck (`add_club_admin/leader/member`, `approve_social_club_waitlist_user`, `create_social_club_event`, …) | ⚠️ house-admin.js موجود ولی پوشش کامل نیست | مقایسهٔ سطر‌به‌سطر با api_routes.txt (فایل اسکریپت) و افزودن موارد تست‌شدهٔ ۲۰۰ |
| ۱۳ | `download_replay_audio` (دانلود صوت ریپلی — Clubdeck با ffmpeg) | ⚠️ ما get_replay_chunk داریم | دانلود یکجا با join_replay_audio → برای «ذخیرهٔ ریپلی» در تنظیمات |
| ۱۴ | تلمتری: `record_action_trails` در هر سه منبع (در PING_EPS ما هم هست) | ✅ | هیچ |
| ۱۵ | Talk (talkisfun) ۹ مسیر پرداخت/مشاور | — خارج از حوزه | هیچ |
| ۱۶ | ویس‌نوت: `add_conversation_segment` multipart | ✅ داریم (فرم multipart صحیح) | هیچ |

## کدام کلیدها invalid شده؟
- هیچ دلیل متنی‌ای برای invalid بودن کلیدهای اصلی پیدا نشد (هر سه منبع همان کلیدها را جاسازی می‌کنند).
- تنها ابهام: کلید دوم/fallback (ردیف ۲). سنجش نهایی فقط با join واقعی ممکن است و در این دوره انجام نشد (سقف mutating و throttling 503).
- توکن‌های خودمان: همهٔ پراب‌ها 503 (throttle سطح IP) — وضعیت اعتبار توکن‌ها نامعلوم ماند، نه باطل‌شده.

## اولویت پورت (پیشنهاد به کارفرما)
1. ردیف ۲ (زنجیرهٔ fallback Agora) — یک‌خطی، ریسک صفر، خودتشخیص.
2. ردیف ۵ (web_listener) — درگاه رسمی وب برای شنونده.
3. ردیف ۹ و ۱۰ — لاگین و پوشش هدر.
4. ردیف ۷ و ۸ — دو endpoint جدید با پراب تک‌هزینه‌ای.
