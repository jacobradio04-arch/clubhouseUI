# منبع ۲ — Clubdeck 2.6.5 (الکترون)

منبع: نصاب `Clubdeck.Setup.2.6.5.exe` (آخرین ریلیز GitHub، تأیید 2026-12-19) → `$PLUGINSDIR/app-64.7z` → `resources/app.asar` (≈۱۳۹MB) → unpack. باندل‌ها در `/root/rea3/clubdeck/asar/` (main.prod.js ۱.۲MB + renderer.prod.js ۲.۷MB) با جدول رشته‌های دیکد‌شده.

## ۱) اندپوینت‌ها — ۱۹۷ مسیر (شواهد: scripts/api_routes.txt)
پایه: `https://www.clubhouseapi.com/api` + همهٔ روت‌ها از جدول رشتهٔ main bundle. لیست کامل در فایل متنی؛ بخش‌های خاص دسکتاپ که در APK وب نیستند:

| گروه خاص Clubdeck | مسیرها |
|---|---|
| مدیریتی هاوس (لایهٔ Clubdeck روی Social Club) | `create_club`, `delete_club`, `add_club_admin`, `add_club_leader`, `add_club_member`, `add_club_topic`, `approve_social_club_waitlist_user`, `create_social_club_event`, `grant_social_club_invites`, `set_social_club_public_channel_settings`, `add_social_club_pinned_chat`, `add_social_club_location`, `can_create_social_club` |
| ریپلی/ضبط | `download_replay_audio`, `join_replay_channel`, `replay_active_ping`, `hide_self_from_replay_audience`, `get_channel_replayers`, `get_channel_shares` |
| موج (wave) | `send_wave`, `cancel_wave`, `accept_wave`, `suspend_wave` |
| misc | `get_followers_to_follow`, `resync_contacts`, `record_action_trails`, `report_incident`, `autocomplete_location` |

## ۲) کلیدها
| کلید | مقدار | محل |
|---|---|---|
| Agora App ID | `938de3e8055e42b281bb8c6f69c21f78` | main.prod.js (تأیید متقابل با وب و APK) |
| کلید دوم ۳۲هکسی | `37b8f15903f99f12e6167793e51386c7` | main.prod.js — در وباپ ما به‌عنوان Agora fallback استفاده شده؛ در وب رسمی به‌عنوان Amplitude ثبت شده بود (سرنخ: احتمال یک کلید واحد برای دو محصول یا دو نسل) |
| PubNub sub/pub | `sub-c-a4abea84-…` / `pub-c-6878d382-…`، origin `clubhouse.pubnub.com` | main.prod.js |
| Amplitude (سروری @amplitude/node) | کلید در `init(<key>)` — یکی از دو ۳۲هکسی بالا | main.prod.js |
| Sentry/Mixpanel/Segment | **هیچکدام** — صفر hit | هر دو باندل |

## ۳) هدرها و auth
- `Authorization: Token <access_token>` (لیترال `'Token '`), `CH-DeviceId`, `CH-UserID`, `CH-AppVersion`, `CH-AppBuild`
- **UA switching:** `userAgentStatic: 'clubhouse/android'` + دو ست UA (`v1`/`v2`) که با یک **SSL-cert check روی clubhouseapi.com** (کتابخانهٔ get-ssl-certificate) بین آنها سوییچ می‌شود — ضد MITM سمت کلاینت.
- ذخیرهٔ توکن: `electron-json-storage` namespace `com.tenpercent.clubdeck` با رمزنگاری `ncrypt-js` (کلید داخل باندل → حفاظت ضعیف).
- شرط ورود: اکانت باید حداقل یک‌بار در اپ موبایل لاگین کرده باشد (رشتهٔ UI).

## ۴) refresh توکن
- لیترال‌ها: `refresh_token` + `access_token` + `renewToken`/`renewTokenTimeout` در renderer — تمدید خودکار تایمری. endpoint صریح refresh در جدول رشته‌ها نیست (تمدید با کوئزی همان auth route انجام می‌شود؛ UNKNOWN).

## ۵) نکات امنیتی/سوءاستفاده (خلاصهٔ گزارش قبلی، همچنان معتبر)
- `nodeIntegration: true, contextIsolation: false` → هر XSS = RCE کامل.
- پابلیش مستقیم PubNub با کلید جاسازی‌شده ممکن است (با گرانت PAM سمت سرور محدود).
- اسلش‌کامندهای مخفی اتاق: `/justlistening`, `/mute`, `/p`, `/h`.
- ضبط اتاق + ری‌استریم RTMP (restream.io) در سطح دسکتاپ.
