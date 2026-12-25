# منبع ۱ — وب رسمی clubhouse.com/home

یافتهٔ مهم: **نتیجهٔ قبلی REA («وب فقط SPA بازاریابی است، بدون API») دیگر صادق نیست.**
باندل جدید Next.js/Turbopack کلاینت واقعی web_api را حمل می‌کند (احتمالاً مختص نسخهٔ وب لاگین‌شده که در این بیلد هم شامل می‌شود).

## ۱) اندپوینت‌ها — لیست کامل (۵۹ مسیر، شواهد: scripts/web_api_routes.txt)

نکتهٔ ساختاری: وب از پایهٔ `/web_api/...` (نه `/api/...`) استفاده می‌کند. این یعنی سرور برای وب درگاه جداگانه دارد.

| گروه | مسیرها |
|------|--------|
| Auth | `start_phone_number_web_auth`, `complete_phone_number_web_auth`, `resend_phone_number_auth`, `me`, `logout` |
| اتاق | `join_channel`, `leave_channel`, `create_channel`, `get_channel_messages`, `send_channel_message`, `set_channel_title`, `become_speaker`, `emoji_reaction`, `gif_reaction`, `active_ping`, `audience_reply` |
| شنوندهٔ وب (web-only) | `web_listener_join/<code>/`, `web_listener_leave/`, `web_listener_active_ping/` — سه‌گانهٔ مخصوص وب با `session_id` و `recaptcha_token` |
| مهمان (web-only) | `guest_join_channel`, `guest_leave_channel`, `guest_active_ping`, `record_guest_action_trails` (با `CH-AppID: talk` هدر) |
| فید | `get_feed_v3`, `get_edge_stories`, `get_create_channel_targets` |
| پروفایل/جستجو | `get_profile`, `search`, `follow` |
| هاوس‌ها | `get_social_club`, `get_user_social_clubs`, `get_social_club_members`, `get_social_club_messages`, `get_social_club_message_thread`, `send_social_club_message`, `send_social_club_message_emoji_reaction`, `send_social_club_threaded_message`, `update_last_read_social_club_message` |
| DM/ویس‌نوت | `create_conversation`, `get_conversations`, `get_conversation`, `get_conversation_unread_summary`, `delete_conversation`, `update_conversation_title`, `send_conversation_emoji_reaction`, `add_conversation_segment`, `delete_conversation_segment`, `mark_conversation_segment_listened`, `ask_question_about_conversation`, `ask_question_about_me` |
| Talk (محصول جدید talkisfun) | `talk/get_config`, `talk/update_name`, `talk/update_username`, `talk/start_web_call`, `talk/setup_payment`, `talk/save_payment_method`, `talk/get_advisor_status`, `talk/set_web_call_experiment`, `get_friend_zone_match` |
| تلمتری | `record_action_trails` |
| مسیرهای داینامیک | `JOIN_WEB_LISTENING_CHANNEL: /web_api/join_channel/<code>/` — با اسلش پایانی و قالب پارامتری |

**جدید و قابل پورت برای کلابوب:**
- `get_edge_stories` — استوری‌های اِج (در APK هم؟)
- `get_friend_zone_match` / `GET_FOF_MATCH` = `/web_api/get_friend_zone_match`
- سه‌گانهٔ web_listener (پیوستن شنوندهٔ وب با session جدا + ping)
- جریان مهمان (guest) با recaptcha_token

## ۲) کلیدهای عمومی (دو ست config داخل باندل، انتخاب با env: prod/staging/local)

| کلید | ست پروداکشن (pk_live) | ست استیجینگ (pk_test) |
|------|------------------------|------------------------|
| Agora | `938de3e8055e42b281bb8c6f69c21f78` | `3489b00d5d104a45a00513316a32d3e4` |
| PubNub origin | `clubhouse.pubnubapi.com` | همان |
| PubNub pub/sub | `pub-c-6878d382-…` / `sub-c-a4abea84-…` | `pub-c-c1276215-…` / `sub-c-0199cb66-…` |
| Stripe | `pk_live_51QiNMqDjlClzQxJmooY1cLnV6UGcO3gvz…` | `pk_test_51Qr31H…` |
| reCAPTCHA site key | `6Lf8IJcsAAAAAHr6Puq4KiD0A7jnz0ndgJUihuN2` | همان |
| Giphy | `SRLj4…` (در باندل نمایش کوتاه‌شده) | — |
| Marker.io | `6362b73aade6d7dd1975e893` | — |
| Sentry | ارجاع به Sentry در باندل (DSN عمومی نیست؛ runtime) | — |

همه قابل override با env `NEXT_PUBLIC_AGORA_KEY`, `NEXT_PUBLIC_PUBNUB_*`, `NEXT_PUBLIC_CH_API_BASE_URL`, … (مکانیسم config کامل: `{local, staging, prod}` per-key + selector با `NEXT_PUBLIC_IS_STAGING`).

## ۳) هدرها و مکانیسم درخواست

- کلاینت HTTP: axios با `withCredentials: true` — **احراز هویت وب با کوکی سشن است، نه هدر Token.** (هیچ `Authorization: Token`/`Bearer` ارسالی از لایهٔ API وب دیده نشد؛ فقط کد Basic-auth داخلی axios که ربطی ندارد.)
- CSRF: کوکی `csrftoken` → هدر `X-CSRFToken` (ثابت در باندل: `XSRF:{COOKIE_NAME:"csrftoken",HEADER_NAME:"X-CSRFToken"}`)
- هدرهای اختصاصی وب: `CH-Web-AppVersion` و `CH-Web-Version` (هر دو = نسخهٔ باندل) + برای مسیرهای Talk/Guest هدر `CH-AppID: talk`
- **هیچ CH-DeviceId/CH-AppBuild در وب نیست** — fingerprint وب = کوکی سشن + CSRF.
- تاکنون در باندل home.html هیچ `clubhouse.com/app` مسیر لاگین واقعی پیدا نشد؛ auth وب با `start_phone_number_web_auth` انجام می‌شود.

## ۴) مکانیسم auth refresh در وب
- مدل: سشن کوکیی؛ **هیچ refresh_token در باندل وب یافت نشد** (برخلاف Clubdeck). تمدید احتمالاً سمت کوکی/سرور است.

## ۵) URLهای پراکندهٔ مفید
`tos.clubhouse.com`, `privacy.clubhouse.com`, `golive.clubhouse.com`, `talkisfun.com` (+staging), `clubhouse.app.link` (Branch)، CDN استاتیک از env.
