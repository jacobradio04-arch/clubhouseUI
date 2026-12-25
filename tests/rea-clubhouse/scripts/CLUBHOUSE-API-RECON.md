# Clubhouse API — مهندسی معکوس کامل Clubdeck 2.6.5
تاریخ: 2026-12-14 — روش: استخراج app.asar + دیکود کردن جدول رشته‌ها (۲۷۰۲ رشته) + تحلیل runtime

## ۱) کانفیگ هسته (تمام مقادیر decode شده و واقعی)

| مورد | مقدار |
|---|---|
| API Base | `https://www.clubhouseapi.com/api` |
| PubNub Realtime | `https://clubhouse.pubnub.com` |
| PubNub Publish Key | `pub-c-6878d382-5ae6-4494-9099-f930f938868b` |
| PubNub Subscribe Key | `sub-c-a4abea84-9ca3-11ea-8e71-f2b83ac9263d` |
| Agora App ID (صدا) | `938de3e8055e42b281bb8c6f69c21f78` |
| Agora/App cert دوم | `37b8f15903f99f12e6167793e51386c7` |
| User-Agent جعلی (spoof iOS) | `Clubhouse/297 CFNetwork/1220.1 Darwin/20.3.0` |
| UA دوم | `clubhouse/android` |

## ۲) هدرهای احراز هویت (هر درخواست)
- `CH-DeviceId` — UUID دستگاه (تولید محلی)
- `CH-UserID` — پس از لاگین (قبلش `<0>`)
- `CH-AppVersion` — مثلاً `2.6.5`
- `CH-AppBuild` — شماره بیلد
- `CH-Locale` / `CH-Languages` — مثلاً `en-US`، `en-US;q=1`
- `Authorization: Bearer <access_token>` — از complete_phone_number_auth
- `Content-Type: application/json; charset=utf-8`
- Refresh: توکن `refresh_token` جدا ذخیره می‌شود

## ۳) فلو لاگین
1. `POST /start_phone_number_auth` — بدنه: `phone_number` (+کشور)
2. `POST /resend_phone_number_auth`
3. `POST /complete_phone_number_auth` — کد SMS → پاسخ: access_token، refresh_token، user_profile
4. مسیر جایگزین: `userAgentAuth` / `completeMobileAuth` (انتقال توکن از اپ موبایل)

## ۴) نقشه کامل Endpoint ها — ۱۹۸ مسیر
(فایل کامل: api_routes.txt — گروه‌بندی خلاصه)

**Auth/اکانت:** start_phone_number_auth، complete_phone_number_auth، resend_phone_number_auth، me، update_name، update_bio، update_username، update_photo، get_settings، update_settings...

**Room/Channel:** get_channels، get_channel، join_channel، leave_channel، create_channel، end_channel， become_speaker، invite_speaker، uninvite_speaker، mute_speaker， make_moderator， make_channel_public/private/social， set_channel_title， audience_reply، raise_hands، change_handraise_settings، get_handraise_queue...

**Replay:** get_replays، save_replay، unsave_replay، download_replay_audio، join_replay_channel، replay_active_ping، disable_replay، hide_self_from_replay_audience، get_replay_chunk...

**Club:** get_clubs، get_club، create_club، follow_club، unfollow_club، add_club_member/admin/leader/topic/rules/photo/description، search_clubs، get_club_nominations، approve/reject_club_nomination...

**Social Club (نسخهٔ جدید روم‌ها):** create_social_club، join_social_club، join_social_club_lounge، rejoin_social_club، get_social_club، get_social_club_members، send_social_club_message، send_social_club_threaded_message، emoji_reaction ها، pin/unpin، waitlist کامل، rsvp_social_club_event، create/edit/delete_social_club_event، suspend_waves/unsuspend_waves/cancel_wave(s)، send_wave/accept_wave/get_received_waves/get_initiated_waves...

**Chat/DM:** get_chats، create_chat، send_chat_message، get_conversation(s)، create_conversation، delete_conversation، accept/ignore_dm_conversation_request، add_conversation_segment(+attachment)، mark_conversation_segment_listened...

**Topics/جستجو:** get_all_topics(+annotated/by_category)، search، search_users، search_topics، search_clubs، get_topic، get_users_for_topic، autocomplete_location...

**دنبال‌کردن:** follow/unfollow، get_followers، get_following، get_mutual_follows، ignore/reject_follow، get_followers_to_follow، get_suggested_follows(_all)...

**Notification/Action:** get_notifications، get_actionable_notifications، ignore_actionable_notification، report_incident، update_nsfw_status، get_activities، expand_activities...

**بقیه:** invite_to_app، get_users_and_contacts_to_invite، get_suggested_invites/speakers، get_events(+for_club/for_user)، rsvp_event، create_permalink، get_hyperview، perform_hyperview_action، upload_contacts، block/unblock، get_blocked_users...

## ۵) Realtime
- PubNub برای رویدادهای زندهٔ روم (speakers، hand raise، emoji) با کلیدهای بالا + توکن `pubnub_token` از سرور
- Agora برای صدا با App ID بالا + توکن agora از join_channel

## ۶) نتیجه برای کلاینت لینوکسی
همهٔ مسیرها + هدرها + کلیدها استخراج شد. کلاینت فقط باید:
1. spoof UA آیفون + هدرهای CH-* بسازد
2. فلو SMS را طی کند → توکن‌ها
3. REST روی clubhouseapi.com/api + PubNub برای realtime + Agora برای صدا

## ۷) فایل‌های شواهد (داخل همین zip)
- decoded_strings.txt — ۲۷۰۸ رشته decode شده
- api_routes.txt — ۱۹۸ endpoint
- decoded_other.txt — بقیه رشته‌ها
- asar/ — سورس کامل استخراج‌شده (بخش dist و main.prod.js)
- rea-home.md — خروجی REA
