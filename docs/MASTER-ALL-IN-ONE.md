# شناسنامهٔ کامل کلیدها و اندپوینت‌های کشف‌شده تا امروز — پشتهٔ Clubhouse + پروژهٔ ما

تاریخ: 2026-12-25 — این فایل «همه‌چیزِ تا الان» است: سه کلاینت رسمی (APK 26.12.08، وباپ clubhouse.com، Clubdesk 2.6.5) + پروژهٔ خودمان (بات PersianClub).

---

## بخش الف) کلیدها و توکن‌ها

### اپ اندروید Clubhouse — com.clubhouse.app v26.12.08
| کلید | مقدار | سرویس |
|---|---|---|
| Agora App ID | `938de3e8055e42b281bb8c6f69c21f78` | Agora RTC صوت/ویدیو |
| PubNub Publish | `pub-c-6878d382-5ae6-4494-9099-f930f938868b` | چت realtime |
| PubNub Subscribe | `sub-c-a4abea84-9ca3-11ea-8e71-f2b83ac9263d` | چت realtime |
| RevenueCat Android Public Key | `goog_OaEZslRbAgoLSmqXYFvSkLTKDHF` | اشتراک/پرداخت |
| Branch Live Key | `key_live_nk5cHBlBiqGQwtxgJzoFWmfmxqjZ8dPN` | دیپلینک |
| Instabug App Token | `a4358988-97f8-44b8-b3cf-81ddb2327cfb` | گزارش باگ |
| Google API Key | پلیسهولدر `AIzaSy...fEfU` (ریداکت‌شده؛ کلید واقعی runtime تزریق می‌شود) | Google/Firebase |
| Firebase Project ID | `clubhouse-android-32fac` | Firebase |

### وباپ clubhouse.com (Next.js bundles)
| کلید | مقدار | سرویس |
|---|---|---|
| Agora App ID (وب) | `938de3e8055e42b281bb8c6f69c21f78` | Agora |
| Agora App ID (محیط دوم/web listener) | `3489b00d5d104a45a00513316a32d3e4` | Agora |
| PubNub Publish (پرود) | `pub-c-6878d382-5ae6-4494-9099-f930f938868b` | PubNub |
| PubNub Subscribe (پرود) | `sub-c-a4abea84-9ca3-11ea-8e71-f2b83ac9263d` | PubNub |
| PubNub Publish (محیط دوم) | `pub-c-c1276215-1562-4329-ad65-ba7889a6f6dc` | PubNub |
| PubNub Subscribe (محیط دوم) | `sub-c-0199cb66-9ec6-11ea-9123-e6a08f73ae22` | PubNub |
| PubNub Origin | `clubhouse.pubnubapi.com` | PubNub |
| Giphy API Key | `SRLj4jEX3SL4TDpxmVyGKBR96NjFv4Nx` | Giphy |
| Marker.io Key | `6362b73aade6d7dd1975e893` | گزارش باگ درون‌صفحه |
| reCAPTCHA Site Key | `6Lf8IJcsAAAAAHr6Puq4KiD0A7jnz0ndgJUihuN2` | Google reCAPTCHA |

### Clubdesk v2.6.5 (app.asar)
| کلید | مقدار | سرویس |
|---|---|---|
| Agora App ID | `938de3e8055e42b281bb8c6f69c21f78` | Agora |
| PubNub Publish | `pub-c-6878d382-5ae6-4494-9099-f930f938868b` | PubNub |
| PubNub Subscribe | `sub-c-a4abea84-9ca3-11ea-8e71-f2b83ac9263d` | PubNub |
| PubNub Origin | `https://clubhouse.pubnub.com` | PubNub |
| Amplitude API Key (تلمتری کلابدک) | `37b8f15903f99f12e6167793e51386c7` | Amplitude — از جدول اوبفوسکیت با شبیه‌سازی Node.js استخراج شد |

### چیزهایی که نبود (اهداف منفی — هر سه آرتیفکت + تاریخچهٔ git بات)
- AI: OpenAI / Anthropic / Gemini / DeepSeek / Mistral / Groq / Replicate / HuggingFace / OpenRouter — صفر کلید و صفر endpoint
- الگوها: `sk-ant-/sk-proj-`، `AKIA` (AWS)، `xoxb-`، `ghp_`، `BEGIN PRIVATE KEY`، Stripe secret، **Agora App Certificate**، Sentry DSN توکن‌دار، OAuth client secret — صفر
- بات خودمان: کلیدهای AI ندارد؛ Agora CERT فقط از config/env (هرگز کامیت نشده)

---

## بخش ب) اندپوینت‌ها

### API اصلی کلابهاوس
- `https://www.clubhouseapi.com/api/` — API اصلی موبایل/وب (احراز هویت phone auth: `start_phone_number_auth`، `complete_phone_number_auth`، `resend_phone_number_auth`، `call_phone_number_auth`)
- `https://clubhouseapi.com` (برابر اصلی بدون www، در وباپ)
- `https://reactions.clubhouseapi.com/reactions/<id>.png` — ریکشن‌ها
- `https://static-assets.clubhouseapi.com/` و `.../audiofile/` — فایل استاتیک و فایل صوتی
- محیط استیجینگ (نامش در باندل وب لو رفته): `https://staging.clubhouse.com`، `https://staging.clubhouseapi.com`، `https://static-assets.staging.clubhouseapi.com`

### اندپوینت‌های web_api (۵۶ عدد از باندل وب) — پایه: `https://www.clubhouse.com/web_api/`
شامل: `me`، `get_profile`، `follow`، `search`، `get_feed_v3`، `get_edge_stories`، `create_channel`، `join_channel`، `leave_channel`، `active_ping`، `get_channel_messages`، `send_channel_message`، `set_channel_title`، `become_speaker`، `emoji_reaction`، `gif_reaction`، `audience_reply`، `get_conversations`، `get_conversation`، `create_conversation`، `delete_conversation`، `update_conversation_title`، `ask_question_about_conversation`، `ask_question_about_me`، `start/complete/resend_phone_number_web_auth`، `record_action_trails`، `record_guest_action_trails`، `get_social_club*`، `send_social_club_message*`، `get_highlight`، `get_replay_channel`، `get_replay_channel_chunk`، `guest_join_channel/guest_leave_channel/guest_active_ping`، `web_listener_join/leave/active_ping`، `get_friend_zone_match`، `get_invite_conversation` و…

### سرویسهای پشتیبان (کلاینت‌ها به اینها وصل می‌شوند)
- PubNub: `clubhouse.pubnub.com` / `clubhouse.pubnubapi.com` — چت realtime
- Agora: اتصال RTC با App ID بالا (آدرس‌ها داینامیک؛ توکن صوتی هر اتاق از `join_channel`)
- Branch: `api2.branch.io`، `cdn.branch.io`، `clubhouse.app.link/web-open` — دیپلینک
- Sinch: `verificationapi-v1.sinch.com` — تأیید شماره تلفن
- RevenueCat: `api.revenuecat.com`، `api-paywalls.revenuecat.com`، `api-diagnostics.revenuecat.com`، `errors.rev.cat`
- Stripe: `api.stripe.com`، `m.stripe.com`، `connect-js.stripe.com` — پرداخت
- Firebase/Google: `firebaseinstallations.googleapis.com`، `www.googleapis.com`، `play.google.com`
- Instabug: `api.instabug.com`، `monitoring.instabug.com`، `docs.instabug.com`
- Sentry: `docs.sentry.io` (DSN توکن‌دار پیدا نشد)
- Giphy: `api.giphy.com`، `x.giphy.com`، `pingback.giphy.com`
- پشتیبانی: `clubhouseapp.zendesk.com`، `support.clubhouse.com`، SurveyMonkey، Notion (`joinclubhouse`)
- وب: `golive.clubhouse.com`، `tos.clubhouse.com`، `privacy.clubhouse.com`، `www.clubhouse.com/clips/`، `/karma`
- Social Club (سرویس شخص ثالث در کلابدک): `clubhub.site`، `https://www.clubhub.site/room/`

### پروژهٔ خودمان (بات PersianClub)
- رلهٔ API: `POST https://jacobradio.cv/api/<method>` با هدرهای `X-CH-Token` / `X-CH-UID` / `X-CH-DeviceId`، UA «Clubhouse/26.12.08 (build 1039613); Android 26.12.08/1039613»
- آپلود: `https://upload.am/api/v1`
- تلگرام: `https://api.telegram.org`
- کلاینت‌های CH فعلی: uidهای `780017883` (acc2-main)، `1905996765` (jacob-listener)، `1478660490` (india-6900)؛ DeviceId مشترک `5038C325-7F52-4407-9C15-FAFA79214118` (توکن‌ها فقط در `/root/persianclub/ch-sessions.json` با chmod 600 — اینجا عمداً تکرار نشده)
- ریپوها: `jacobradio04-arch/clubhouse-agent-mirror` (میرور پابلیک)، `apmixbot-fa`

---

## جمع‌بندی
- ۱۵ کلید/توکن کلاینتساید-عمومی پیدا شد؛ هیچ secret سرور و هیچ کلید AI در هیچ کلاینت رسمی نیست.
- چیزهای حساس واقعی (Agora Certificate، توکن‌های سشن CH ما، پسوردها) فقط در فایل‌های محرمانهٔ محلی‌اند و عمداً در این گزارش تکرار نشده‌اند.
- منبع‌ها: اسکن کامل ۶ dex + arsc + assets، ASAR 139MB کلابدک (+ دکد جدول اوبفوسکیت)، ۱۲ باندل JS وب با ۵۶ اندپوینت web_api، تاریخچهٔ کامل git بات.


---

### نکتهٔ پل (کلیدها و اندپوینتهایی که بخش ج به شناسنامه افزود)
- اندپوینتهای تازه: `call_phone_number_auth`، `validate_phone_number`، `clubhouseapi.com/api/get_replay_playlist`، `replay-audio.clubhouseapi.com` (رسانهٔ ریپلی)، `ps.pndsn.com` (PubNub fallback)، `d14u0p1qkech25.cloudfront.net` (پراکسی عکس پروفایل)، `download.agora.io` (CDN SDK)
- کلیدهای سرور خودِ UI-stage (در env، اینجا ذخیره نشده): `CH_DIAG_TOKEN`، کوکی `CH_WEB_SESSION_FILE`، SMTP
- LiveKit: در کل پشته صفر ارجاع — بلااستفاده، کلید لازم ندارد
- PubNub keys هاردکد realtime.js همان مقادیر بخش الف است (تطبیق مستقل)

# بخش ج) نقشهٔ کلیدی UI کلاب‌وب — پروژهٔ clubhouseUI-stage
تاریخ: ۱۴۰۵/۱۰/۰۴ · فقط-خواندنی (هیچ فایلی تغییر نکرده)

معماری پایه:
- همهٔ تماسهای authenticated از کلاینت با هدر **X-CH-Token** (توکن کاربر کلابهاوس) + X-CH-UID + X-CH-DeviceId میآیند. سرور آن را به `Authorization: Token …` تبدیل و به `https://www.clubhouseapi.com/api/` (متغیر CH_UPSTREAM) میفرستد (`server.py → _proxy`).
- هدرهای اپ اندروید جعل میشوند (CH-AppVersion/CH-DeviceId per-uid از ch-devices.json، CH-Session-Id در حافظهٔ سرور).
- ورود SMS/ایمیل کاملاً محلی است: `/auth/*` → auth/auth.py → auth-codes.json (+ SMTP برای ایمیل). توکن واقعی پس از verify از upstream `start/complete_phone_number_auth` میآید.
- هیچ کلید Agora یا LiveKit در ریپو نیست: AppID و rtc_token از پاسخ upstream `join_channel` میآیند و SDK لوکال `static/AgoraRTC_N-4.20.0.js` مصرف میشود. LiveKit در کل کد صفر ارجاع دارد.
- Realtime = PubNub با sub/pub key هاردکد در realtime.js (وابستگی خارجی؛ بدون authKey، فالبک polling).

## ج-۱) فهرست صفحات / منوها / مودالها / تبها

### روتر اصلی (app.js — ROUTE_TABLE خط ۵۵۶۶)
| مسیر | تابع رندر | فایل |
|---|---|---|
| /login | loginScreen، emailAuthScreen (تبهای «ورود با رمز»/«کد پیامکی») | app.js |
| / (خانه) | homeScreen | app.js |
| /live | exploreScreen، searchCatScreen | app.js |
| /room/:code | roomScreen، roomEndedScreen | app-room.js |
| /house/:id | clubScreen، myClubsScreen، housesScreen | app-profile.js |
| /user/:uid | profileScreen، othersProfileScreen، mutualListScreen | app-profile.js |
| /replay/:code | joinReplay | app-profile.js |
| /chats | chatsScreen، archivedChatsScreen | app.js |
| /friends | friendsScreen | app.js |
| /notifications | notificationsScreen | app.js |
| /settings | settingsScreen | app.js + app-profile.js |
| deeplink /r/ /h/ /u/ (OGP) | سمت سرور → localStorage ch_deeplink → مسیرهای بالا | server.py |

تببار پایین (`tabs()` در app.js): خانه، جستجو(explore)، دوستان، چتها (+ badge).

### صفحات فرعی app.js
activitiesScreen (تبهای seg)، notifSettingsScreen، diagScreen، eventsScreen، topicScreen، replaysScreen، profileListsScreenSafe (فالوور/فالووینگ).
مودالها/شیتها: iosModal، iosActionSheet، createRoomSheet، notifModal، inviteFriendsModal، openSettingsModal، openProfileModal، searchCatScreen.

### صفحات/شیتها app-profile.js
settingsScreen، accountSection، accountSettings، privacyScreen، langScreen، aboutScreen، profileListsScreen، peopleListScreen، hhNotifsScreen، clubSettingsSheet، clubScreen، housesScreen، pollsScreen، manageReplaysScreen، earningsSheet، karmaSheet، houseReplaysScreen، replayersSheet، replayShare، joinReplay/openReplaySession/rpSttPanel (پخش ریپلی + رونویسی).

### شیتها app-room.js
roomInviteSheet، roomReactionSheet، roomInfoSheet، roomShareSheet، inviteSpeakerSheet، chatSheet، modSheet، userSheet، userMiniCard، roomAdminConfirm/roomAdminAction، roomStatsSheet، roomGameSheet، roomBattleSheet، roomLinkSheet، roomSlash (دستورهای /)، loadHands/loadPoll/live comments.

### roommod.js (پنل مدیریت اتاق)
confirmSheet (rm-c)، pollForm (openPollForm)، inviteSheet (فالوورها + گویندههای اخیر + کد دستی)، stage/سوییچ حامها.

### house-admin.js (پنل ادمین هاوس — شیت تزریقی)
مدیریت اعضا (حذف/افزودن/دعوت)، دعوتنامهها، پیامهای هاوس + ترد، ساخت چت گروهی و پیام، ساخت هاوس (can_create_social_club / create_social_club)، لینک دعوت unified.

### app-dossier (صفحهٔ مستقل /dossier/<uid>)
app-dossier.html + app-dossier.js — کارنامهٔ کاربر با دورههای ۷/۳۰/۹۰ روز.

## ج-۲) جدول اتصال: بخش UI → endpoint → وابستگی خارجی

کلیدها: **CH** = توکن کاربر کلابهاوس (X-CH-Token) · **COOKIE** = کوکی سشن وب clubhouse.com (CH_WEB_SESSION_FILE) · **AGORA** = AppID/Cert (واقعیت: از پاسخ join_channel upstream میآید، کلید محلی لازم نیست) · **LK** = LiveKit (استفاده نشده) · **هیچ** = کاملاً لوکال/بیکلید.

| بخش UI | تابع | endpoint(ها) | مسیر server.py → مقصد | وابستگی خارجی | کلید لازم |
|---|---|---|---|---|---|
| لاگین: تب کد پیامکی/ایمیل | loginScreen، emailAuthScreen | POST /auth/request-code، /auth/verify، /auth/status | auth/auth.py → auth-codes.json (+SMTP ایمیل) | هیچ | **هیچ** |
| لاگین: شمارهٔ تلفن (مسیر upstream) | loginScreen، phoneAuthScreen | start_phone_number_auth، call_phone_number_auth، complete_phone_number_auth، resend_phone_number_auth، validate_phone_number، complete_password_auth | _proxy → clubhouseapi.com/api | clubhouseapi (pre-auth) | **هیچ** (پری-ات؛ DeviceId per-تلاش) |
| خوشآمد/آنبردینگ | onboarding | complete_onboarding_step، set_interests، me، invite_to_app | _proxy → clubhouseapi | clubhouseapi | **CH** |
| تب خانه / فید | homeScreen، renderLiveSlides | me، get_feed_v3، get_discovery_feed، get_recent_channels_speakers، get_suggested_follows_all/friends_only، get_activities، expand_activities، follow_multiple، get_followers_to_follow، check_for_update، record_action_trails | _proxy → clubhouseapi (کش TTL + throttle ۶ همزمان) | clubhouseapi | **CH** |
| ساخت اتاق | createRoomSheet | create_channel، invite_to_existing_channel، get_channel | _proxy → clubhouseapi | clubhouseapi | **CH** |
| ورود به اتاق صوتی | roomScreen → joinAudio | join_channel (rtc_token + agora appid از پاسخ)؛ SDK لوکال AgoraRTC_N-4.20.0.js + فالبک CDN download.agora.io | clubhouseapi + Agora SD-RTN | **AGORA** (AppID از upstream؛ Cert سمت کلابهاوس است) | **CH** |
| Realtime اتاق/نوتیف | realtime.js | PubNub subscribe (user/channel/channel_user)؛ PAM token از pubnub_token پاسخ join | clubhouse.pubnub.com / ps.pndsn.com + فالبک polling | **PubNub keys هاردکد** | **CH** (برای join/PAM grant) |
| چت زندهٔ اتاق (کامنتها) | loadLiveComments، chatSheet، toggleMsgLike | get_channel_messages، send_channel_message، delete_channel_message، get_channel_message_likes، emoji_reaction، enable/disable_channel_messages، disable_channel_clips | _proxy → clubhouseapi | clubhouseapi | **CH** |
| نظرسنجی اتاق | loadPoll | get_channel_user_poll، submit_channel_user_poll_vote | _proxy | clubhouseapi | **CH** |
| دست بلندشدن | loadHands | get_handraise_queue، update_handraise_queue_setting، dismiss_handraise_request | _proxy | clubhouseapi | **CH** |
| مدیریت اتاق (مود/بلاک/ریپورت) | modSheet، roomAdminAction، userSheet | become_speaker، invite_speaker، uninvite_speaker، make_moderator، mute_speaker، block_from_channel، block/unblock، report_channel، report_user، set_channel_title، leave_channel، active_ping، follow | _proxy | clubhouseapi | **CH** |
| heartbeat اتاق | active_ping در roomScreen | active_ping | _proxy | clubhouseapi | **CH** |
| شیت آمار شنونده | roomStatsSheet | GET /roomstats?channel= | prof_stats → stt-live/<ch>/profile.json از snapshotهای get_channel | هیچ | **هیچ** (داده از CH برای snapshot) |
| بازی/جنگ اتاق (دستهٔ ۲) | roomGameSheet، roomBattleSheet | GET/POST /roomgame، /roombattle | room_game_state/action، room_battle_* → فایلهای stt-live/<ch> | هیچ | **هیچ** |
| لینک معرفی اتاق | roomLinkSheet، loadRoomLink | GET/POST /roomlink | فایل stt-live/<ch>/roomlink.json؛ POST گیت authed_uid (پرسوجوی /me) | هیچ | نوشتن: **CH**؛ خواندن: هیچ |
| مناظره (لاگ نوبت + رأی A/B) | roomSlash/dv، debate UI | GET/POST /debate/log، /debate/vote | stt-live/<ch>/debate.jsonl + votes.json | هیچ | **هیچ** |
| رونویسی زندهٔ اتاق (caps) | cap* در app-room.js | POST /stt/live (چانک صوتی webm)، /stt/live/end، GET /stt/live/lines | stt_live.py → صف داخلی → daemon TinyASR لوکال (tinyasr-daemon + silero VAD) | ASR محلی | **هیچ** |
| شیت واکنشها/ایموجی | roomReactionSheet، loadReactions | emoji_reaction، get_channel | _proxy | clubhouseapi | **CH** |
| پخش ریپلی | joinReplay، openReplaySession، replayCard | join_replay_channel، get_replay_chunk، replay_active_ping، add_replay، disable_replay، save/unsave_replay، get_channel_replayers، get_replays، get_saved_replays | _proxy → clubhouseapi | clubhouseapi | **CH** |
| رسانهٔ ریپلی (HLS/MP3) | rb* player، hls.min.js | GET /rp/<uuid> → clubhouseapi /api/get_replay_playlist؛ GET /ra/… → replay-audio.clubhouseapi.com | پراکسی رسانهٔ سرور (فقط UA، بدون توکن) | clubhouseapi + replay-audio | **هیچ** |
| رونویسی ریپلی | rpSttPanel | POST /stt/queue، GET /stt/status، /stt/transcript | stt_service.py → دانلود ریپلی با توکن درخواستدهنده (join سمت سرور) → TinyASR محلی | ASR محلی + clubhouseapi | **CH** (برای join سرور) |
| دانلود MP3 ریپلی / کلیپ | rpDownload، /rpmp3؛ کلیپ: rpclip | POST /rpmp3?name=، /rpclip + GET /clipjob، /clips، /clips/<f> | ffmpeg سمت سرور (pipe TS→MP3؛ کلیپسازی بازه)؛ کتابخانه در media/ | ffmpeg محلی | **هیچ** |
| پروفایل خودی/دیگری | profileScreen، othersProfileScreen | get_profile، get_profile_feed، get_profile_poll_feed، get_profile_replay_feed، get_followers?user_id=، get_received/initiated_waves، send/cancel/suspend/accept_wave، get_user_badges، get_user_social_clubs، update_bio | _proxy | clubhouseapi | **CH** |
| ویرایش پروفایل/عکس | openProfileModal، accountSettings | update_account، /api/upload/update_photo | multipart → clubhouseapi | clubhouseapi | **CH** |
| داشبورد درآمد | earningsSheet | earnings_dashboard | _proxy | clubhouseapi | **CH** |
| هاوس (کلوپ) | clubScreen، housesScreen، myClubsScreen | get_social_club، get_social_club_members/highlights_feed/messages/events/waitlist، join/leave_social_club، join_social_club_waitlist، approve/ignore_waitlist، search_members، rsvp_social_club_event، get_social_club_event_rsvp_list، report_social_club | _proxy | clubhouseapi | **CH** |
| پنل ادمین هاوس | house-admin.js | ha() → هر endpoint /api/* (get_social_club_members، add/remove_social_club_member، search_users_to_invite، grant_invites، get/send_social_club_message، thread، create_chat، chat CRUD، create_social_club، get_unified_invite_link) + POST /api/upload/add_conversation_segment | _proxy / multipart relay → clubhouseapi | clubhouseapi | **CH** (به‌علاوه نقش ادمین سمت upstream) |
| دوستان | friendsScreen | get_contacts، remove_all_contacts، get_followers/following، follow/unfollow/accept/ignore_follow، search_users، search، clear_recent_searches | _proxy | clubhouseapi | **CH** |
| چتها (DM) | chatsScreen، archivedChatsScreen | get_chats، get_conversations، get_conversation_summary، search_dm_conversations، create_conversation، accept/hide_dm_conversation_request، mark_as_read/listened، add/delete_conversation_segment، send_conversation_emoji_reaction | _proxy | clubhouseapi | **CH** |
| پیام صوتی DM | (آپلود گفتگو) | POST /api/upload/add_conversation_segment | multipart relay → clubhouseapi | clubhouseapi | **CH** |
| نوتیفیکیشنها | notificationsScreen، notifModal، notifSettingsScreen | get_activities، update_notifications، get_settings، get_language_preferences | _proxy | clubhouseapi | **CH** |
| اکتیویتیها | activitiesScreen | get_activities، expand_activities، get_feed_v3 | _proxy | clubhouseapi | **CH** |
| رویدادها | eventsScreen | get_social_club_events، create_social_club_event، rsvp | _proxy | clubhouseapi | **CH** |
| جستجو/اکتسپلور | exploreScreen، searchCatScreen، topicScreen | search (با limit_to_object_types چوک شده)، get_discovery_feed، topicها | _proxy | clubhouseapi | **CH** |
| تنظیمات | settingsScreen، accountSettings، privacyScreen، langScreen، aboutScreen | get_account_settings، update_account، update_nsfw_status، enable/disable_message_requests، get_blocked_users، get_language_preferences، update_language_preferences، get_settings، check_for_update | _proxy | clubhouseapi | **CH** |
| نشست همیشه‌زنده | session-keepalive.js | POST /api/me، /api/refresh_token (توکن)، POST /keepalive-log | _proxy / فایل keepalive.log محلی | clubhouseapi + محلی | **CH** (refresh) |
| ضدفیلتر | af-switcher.js | GET /af/health (و /healthz) | پاسخ سبک داخلی | هیچ | **هیچ** |
| کارنامه (داسیه) | /dossier/<uid>، app-dossier.js | GET /dossier/api?user_id=&period=؛ GET /api/get_profile؛ رسانه از /rp /ra /rpmp3 | dossier.py (فایل dossier-data، تپ ۶۰ث از پاسخهای پراکسی)؛ گیت: فقط کارنامهٔ خود کاربر | محلی + clubhouseapi | **CH** (و فقط خودش) |
| تصاویر پروفایل/هاوس | همهجا | GET /img-proxy/<path> | پراکسی d14u0p1qkech25.cloudfront.net با کش img-cache | cloudfront | **هیچ** |
| رونویسی لینک اشتراک | share/resolve | GET /resolve?url= | fetch صفحهٔ clubhouse.com (whitelist دامنه) و استخراج channel | clubhouse.com | **هیچ** |
| تشخیص مالک/ادمین | diagScreen، /admin UI (در server.py) | GET /diag، /stats، /registry، POST /admin/op، /api/web_listener/session | داخلی؛ /admin/op = ffmpeg RTMP ریاستریم/ضبط؛ WL session → ذخیرهٔ کوکی سشن وب | محلی + ffmpeg | **CH_DIAG_TOKEN** (هدر X-Diag-Token)؛ WL سشن: **COOKIE** |
| شنوندهٔ وب رسمی (REA web_listener) | — (فقط سرور، کلاینت استاتیک صدا نمیزند) | POST/GET /api/web_listener/join/leave/state/session | _wl_gateway → WL_UP = clubhouseapi.com/web_api/ با هدرهای CH-Web-* + کوکی CH_WEB_SESSION_FILE + CSRF | web_api رسمی | **CH** + **COOKIE** |

## ج-۳) چه چیزی بدون کلید/توکن کار نمیکند

### کاملاً بیکلید کار میکند (حتی بدون لاگین)
- صفحهٔ /login (کد پیامکی/ایمیل محلی با auth-codes.json)، تلاش OTP از مسیر upstream (`start_phone_number_auth`) — پری-ات است، توکن نمیخواهد.
- `/af/health`، `/r/ /h/ /u/` deeplink OGP، تصاویر `/img-proxy`، `/resolve`.
- رسانهٔ ریپلی `/rp` و `/ra` (فقط UA)، `/rpmp3`، `/rpclip`، `/clips`، `/clipjob`.
- `/roomstats`، `/roomgame`، `/roombattle`، GET `/roomlink`، `/debate/log`، GET/POST `/debate/vote`، GET `/stt/live/lines`، `/stt/status`، `/stt/transcript`.
- endpointهای diag/admin فقط با **CH_DIAG_TOKEN** (هیچ ربطی به توکن کلابهاوس ندارد).

### بدون توکن کاربر کلابهاوس (X-CH-Token) کار نمیکند — ROUTE_TABLE همه را به S.token گیت میکند
- تب خانه، اکسپلور/جستجو، دوستان، چتها، نوتیفیکیشن، اکتیویتی، تنظیمات، پروفایل، هاوس، رویدادها، ریپلیها — یعنی **تمام تبها و صفحات اصلی وباپ**.
- ورود به اتاق زنده (join_channel) و همهٔ کنشهای اتاق (میک، چت، مود، دست بلند، واکنش، نظرسنجی، ping).
- پخش ریپلی به‌مثابهٔ شنوندهٔ واقعی (join_replay_channel/get_replay_chunk) و رونویسی ریپلی (/stt/queue چون سرور با توکن درخواستدهنده join میکند).
- پنل ادمین هاوس (house-admin.js) و آپلود تصویر/پیام صوتی (multipart relay).
- نوشتن لینک اتاق (/roomlink POST) و کارنامه (/dossier/api).
- سشن همیشه‌زنده (refresh_token).
→ **باید تامین شود:** توکن معتبر کاربر کلابهاوس — که فقط از مسیر لاگین SMS/OTP upstream (`complete_phone_number_auth`) یا refresh_token بهدست میآید و در localStorage (ch_token) میماند. هیچ فایل کلید ثابتی در سرور این را جبران نمیکند.

### کوکی سشن وب clubhouse.com (CH_WEB_SESSION_FILE)
- فقط برای مسیر `/api/web_listener/*` (درگاه شنوندهٔ وب رسمی REA → web_api) استفاده میشود. **هیچ فایل UI فعلی آن را صدا نمیزند** — مصرفکنندهٔ آن ابزار سروری/مالک است. تزریق کوکی از POST /api/web_listener/session با CH_DIAG_TOKEN انجام میشود.
- بدون آن: WL join به upstream میرود ولی درخواستهای محافظتشدهٔ web_api پاسخ نمیدهند؛ بقیهٔ UI تحتتأثیر نیست.

### Agora / LiveKit
- **LiveKit: هیچ استفاده‌ای در کل پروژه ندارد** — نیازی به کلید LiveKit نیست.
- Agora: AppID و rtc_token در پاسخ `join_channel` از clubhouseapi میآیند؛ کلاینت فقط SDK را لود میکند (لوکال + فالبک CDN). پس **AppID/Cert محلی لازم نیست**؛ اگر upstream توکن RTC ندهد صدا نمیشود و ریشه در توکن/حساب کلابهاوس است، نه کلید محلی. (mic publish هم از همان کلاینت AgoraRTC است.)

### PubNub (وابستگی خارجی هاردکد)
- realtime.js با sub/pub key ثابت subscribe میکند؛ بدون گرانت PAM (pubnub_token پاسخ join) پیامهای زندهٔ اتاق denied میشوند و به فالبک polling میافتد — UI کار میکند ولی realtime کممورد. کلید PAM را فقط upstream در پاسخ join میدهد.

### جمعبندی تامین
1. توکن کاربر کلابهاوس (از لاگین SMS) — شرط کار ۹۰٪ UI.
2. CH_DIAG_TOKEN (env سرور) — برای diag/admin/WL-session.
3. کوکی CH_WEB_SESSION_FILE — فقط اگر درگاه شنوندهٔ وب رسمی (web_listener) میخواهی.
4. Agora AppID/Cert و LiveKit — نیازی به تامین محلی نیست (Agora از پاسخ join_channel؛ LiveKit بلااستفاده).
5. SMTP (env auth) — فقط برای شاخهٔ ورود با ایمیل؛ شاخهٔ SMS محلی فایل auth-codes.json است.

---

# بخش د) تکمیلی — یافتههای اسکن مستقل APK 26.12.08 + اینونتوری کامل endpointها (مرجز ۳: merge نهایی)

## د-۱) اصلاح و تکمیل بخش الف
- **Sentry DSN کامل پیدا شد** (بند «نبود» اصلاح شد): `https://18e5c1…6471@o325556.ingest.sentry.io/5714142` — از بایت خام AndroidManifest (meta-data `io.sentry.dsn`؛ XML دیکودشده ماسک بود).
- **Firebase App ID کامل:** `096237342636:android:c800b1b9e5ee70d1f8a409` (Sender ID: `096237342636`) از resources.arsc.
- **reCAPTCHA اندروید:** کلید در SDK گوگل است؛ endpoint تأیید: `https://www.gstatic.com/recaptcha/verify_key/orcas/prod/android/verify_key.txt` + `https://www.recaptcha.net/recaptcha/api3`.
- **Amplitude:** کلید آن فقط در Clubdesk است؛ در APK 26.12.08 کل SDK حذف شده — برای کلاینت وب/اندروید جدید نیازی نیست.
- **static-assets CloudFront رسمی:** `d3qzfh5bsuvlnt.cloudfront.net` (classes3.dex) — **متفاوت از** `d14u0p1qkech25.cloudfront.net` که img-proxy ما استفاده میکند؛ اگر عکسها ۴۰۳ شدند این دامنهٔ جایگزین است.
- **دامنهٔ جدید بکاند:** `https://api-production.8-lives-cat.io/` (میراژ سرویسهای جدیدتر کلابهاوس) — برای endpointهای آینده باید چک شود.
- **PubNub sub/pub در APK دقیقاً یکسان با realtime.js ما** (خطوط ۱۱-۱۲) ✅ — تطبیق مستقل از سه منبع (APK/وب/کلابدک).
- **Agora App ID** (`938de3e…f78`) در کد ما نیست؛ ما به پاسخ `join_channel` وابستهایم — میتوان به‌عنوان fallback هاردکد شود (فقط AppID؛ هرگز Cert در کلاینت نبوده و نباید باشد).
- `replay-audio.clubhouseapi.com` در APK 26.12.08 یافت نشد — ساخت لینک سمت سرور است؛ پراکسی `/ra` ما سالم است.
- **Giphy key (وب) → فرصت:** کلاینت ما واکنش GIF ندارد؛ endpoint رسمی `gif_reaction` و `get_channel_reactions` (GET_ONLY در سرور ما، UI صدا نمیزند) آمادهٔ اتصالاند.

## د-۲) جمعبندی اینونتوری endpointها (مجزا در /root/clubhouse-ENDPOINTS-FULL.md)
- **بخش الف:** ~۱۴۰ endpoint پوششدادهشده در ۸ گروه (احراز/فید/اتاق/ریپلی/پروفایل/DM/هاوس/تنظیمات + web_listener و سرور-محلی).
- **بخش ب — ناقص/مرده (۱۴):** ۱۱ رکورد registry مرده (get_following بدون فراخوان، پیامهاوس ارسالی، create_social_club_event بدون UI، …)، ۲ suspect (get_mutual_follows، get_recent_channels_speakers)، feature-flag بستهٔ set_channel_banner، events خالی، گیتهای کوکی web_listener.
- **بخش ج — غایب در UI ما (~۳۵):** مهمترینها: `end_channel` (**در گزارشهای قبلی اشتباهاً «داریم» ثبت شده بود — substring از send_channel_message بود؛ واقعاً غایب»**)، `mute_other_speakers`، `set_chat_permission`، واکنشهای صوتی/GIF/پولی، `create_clip`، room recap، preview/surfer join، ویرایش کامل کانال، post/repost، nearby rooms، who-viewed-you، age verify، کل مونتایز جز earnings_dashboard.
- **نقاط اتصال آماده:** `get_channel_reactions` (GET_ONLY سرور) برای شیت واکنشها؛ `gif_reaction` با کلید Giphy وب؛ `end_channel` باید به roomEnded path اضافه شود.

## د-۳) وضعیت کلیدهای سرور خودمان (خلاصهٔ ممیزی قبلی)
| کلید | وضعیت |
|---|---|
| توکن کاربر CH (۲ اکانت هند) | ⚠️ دارد؛ تست گره به رفع 503 لبه |
| تونل لبه (CH_UPSTREAM→3212 از 43.167.4.171) | ❌ 503 فعلی + بدون autossh |
| CH_DIAG_TOKEN | ✅ ست |
| email.env (SMTP) | ❌ غایب |
| کوکی CH_WEB_SESSION_FILE | ❌ غایب |
| Agora/Cert محلی، LiveKit | نیازی نیست (upstream / بلااستفاده) |

---

# بخش ه) اسکن عمیق نهایی — لایهٔ بومی اپ + وباپ (مرجع ۴: merge همهٔ کاوشها)

منابع مجزا: /root/clubhouse-DEEP-RN.md (اپ اندروید، ۳۶۵ متد)، /root/clubhouse-DEEP-WEB.md (وباپ، ~۵۰ endpoint)، /root/clubhouse-APK-KEYS.md، /root/clubhouse-ENDPOINTS-FULL.md، endpointهای خام: /root/clubhouse-xapk/endpoints_final.txt (۳۶۵ سطر)

## ه-۱) اصلاح فرض بزرگ
- `index.android.bundle` منطق اپ نیست — هستهٔ React Native + Hyperview است (صفر رشتهٔ API). **منطق واقعی در ۵ DEX کاتلین بومی است** و از همانها استخراج شد.
- ~۲۰ فایل رمزشدهٔ `\x00IAP\x02` (DexGuard) قابل بازگشایی نیست — مستند، قابل ادعا نیست.
- سامانه فلگ: ماژول `com.clubhouse.experimentation.ExperimentBehavior` + جدول `experiments_table` + override دیباگ محلی — ۲۰+ فلگ client-side با نام دقیق در DEEP-RN.
- **Karma در وباپ وجود ندارد** (صفر match؛ /karma ریدایرکت به support) — karma فقط موبایل: `karmaScore/karmaTiers/KarmaTip` + کوینها + paid reactions + Contributor Rewards.
- کلیپ در وب فقط پخش است؛ ساخت کلیپ فقط موبایل.

## ه-۲) endpointهای جدیدی که تا الان در هیچ اسکنی نبودند
- `api-production.8-lives-cat.io` — بک‌اند جدید کلابهاوس
- `assets.pawwalls.com` — paywall assets (پلتفرم پولی جدید)
- `static-assets.clubhouseapi.com/audiofile/` — فایل صوتی استاتیک
- گست بدون اکانت (وب): `guest_join_channel/active_ping/leave` با path-param — شنوندهٔ مهمان بدون توکن!
- خانوادهٔ Convo async: `add_conversation_segment` (multipart)، `ask_question_about_conversation/me` — **AI سمت کلابهاوس روی گفتگوها**
- `get_friend_zone_match`، `get_edge_stories`، `get_replay_channel(_chunk)`، auth پیامکی وب (`start/complete/resend_phone_number_web_auth`)
- `/__log` (تلمتری وب)، `/redeem_invite_link`
- Stripe Financial Connections، Sinch verification، reactions CDN
- custom voice (کلون صوتی کاربر در اپ!)، incidents، paywall events — از ۳۶۵ متد بومی
- Endpointهای پنهان وابسته به فلگ در DEEP-RN بخشهای اتاق/استیج/handraise/DM

## ه-۳) اسکیما و فلگها (از باندل وب)
- schema بدنهٔ درخواستها + enumها: `handraise_permission` (0-3)، `source` (4-98)، `audio_format_type`، سطحهای privacy — بخش ۳ DEEP-WEB
- فلگهای لو رفته: همهٔ `NEXT_PUBLIC_*`، `enableAuthApiBypass`، `enableMicPermissionBypass` (window `__ch_*`)، reCAPTCHA sitekey
- مسیرهای پنهان وب: `/host-hub`، `/auto-redirect-test`، ۷ لندینگ fraternity هاردکد (`/usc/*`, `/ucsb/aepi`, …)، خانوادهٔ دعوتنامه
- buildId وب فعلی: `Y2QCsxqwmXMN-I_byRDW_`

## ه-۴) نتیجهٔ کاربردی برای کلاینت ما (پل به بخش ج)
- بزرگترین فرصت: **گست join بدون توکن** (وب) — تماشای اتاق بدون لاگین؛ ما نداریم.
- AI سوال روی کانورس (`ask_question_about_*`) — با همان توکن کاربر، UI ندارد.
- واکنش GIF: `gif_reaction` + کلید Giphy داریم — فقط UI لازم دارد.
- `get_channel_reactions` آماده (GET_ONLY سرور ما) — اتصال UI.
- friend zone / guest zone / soundboard با این نامها در 26.12.08 نیستند؛ معادلها: audience سطح Friends، `add_guests_selected`، custom voice + ambient.mp3.


---

---
# پیوست الف — کاتالوگ کامل (کلیدها + امکانات + ۵۳۴ endpoint + شکافها)


# کاتالوگ کامل واحد پشتهٔ Clubhouse — کلیدها، امکانات، endpointها، فلگها، کلاینت خودمان
تاریخ: 2026-12-25 · تجمیع ۸ سند: KEYS-ENDPOINTS-MASTER، ENDPOINTS-FULL، DEEP-RN، DEEP-WEB، APK-KEYS، CLIENTS-SECURITY-AUDIT، ESCALATION-AUDIT، clubhouseUI-KEYMAP + endpoints_final.txt (۳۶۵).
قواعد: مقادیر کلیدی verbatim از سندهای منبع؛ هیچ اسکن تهاجمی انجام نشده؛ ادعای بدون شاهد = UNVERIFIED.

## بخش ۱) کلیدها و توکنها

## ۱-۱) اپ اندروید Clubhouse — com.clubhouse.app v26.12.08 (build 1039613)
| کلید | مقدار (verbatim) | سرویس | منبع |
|---|---|---|---|
| Agora App ID | `938de3e8055e42b281bb8c6f69c21f78` | Agora RTC | MASTER + APK-KEYS + audit |
| PubNub Publish | `pub-c-6878d382-5ae6-4494-9099-f930f938868b` | PubNub چت | MASTER + APK-KEYS |
| PubNub Subscribe | `sub-c-a4abea84-9ca3-11ea-8e71-f2b83ac9263d` | PubNub چت | MASTER + APK-KEYS |
| RevenueCat Android Public Key | `goog_OaEZslRbAgoLSmqXYFvSkLTKDHF` | اشتراک/پرداخت | MASTER + APK-KEYS |
| Branch Live Key | `key_live_nk5cHBlBiqGQwtxgJzoFWmfmxqjZ8dPN` | دیپلینک | MASTER + APK-KEYS |
| Instabug App Token | `a4358988-97f8-44b8-b3cf-81ddb2327cfb` | گزارش باگ | MASTER |
| Firebase Project ID | `clubhouse-android-32fac` | Firebase | MASTER |
| Firebase App ID | `096237342636:android:c800b1b9e5ee70d1f8a409` (Sender: `096237342636`) | Firebase/FCM | MASTER بخش د + APK-KEYS |
| Google API Key | پلیسهولدر ماسکشدهٔ `AIzaSy...fEfU` (کلید واقعی runtime تزریق میشود) | Google/Firebase | MASTER + APK-KEYS |
| Sentry DSN | `https://18e5c1...6471@o325556.ingest.sentry.io/5714142` (بخش میانی DSN در گزارش منبع به همین صورت ماسک/کوتاه ثبت شده — کامل بایتی موجود، اینجا verbatim از سند) | Sentry | MASTER بخش د + APK-KEYS |
| reCAPTCHA Site Key (اندروید) | `6LcNAMYaAAAAAKDxm-jPPMrJvh_VTiWyWy4D9jp3` | reCAPTCHA device attestation | audit (classes.dex) |
| Stripe Publishable (live) | `pk_live_51SnOrRQ6PE05PzmL...` (ادامهٔ رشته در سند audit کوتاهشده) | Stripe پرداخت | audit (classes3.dex) |
| Stripe Publishable (test) | `pk_test_51Spe3wLy7ooN5XGB...` (کوتاهشده در audit) | Stripe تست | audit (classes3.dex) |

نکته: Sentry DSN و کلیدهای Stripe با «...» در گزارش منبع ثبت شدهاند؛ مقدار کامل بایت خام در آرتیفکت موجود است اما این کاتالوگ فقط verbatim سندها را نقل میکند و طول کاملشان را ادعا نمیکند.

## ۱-۲) وباپ clubhouse.com (Next.js، buildId `Y2QCsxqwmXMN-I_byRDW_`)
| کلید | مقدار (verbatim) | سرویس | منبع |
|---|---|---|---|
| Agora App ID (پرود) | `938de3e8055e42b281bb8c6f69c21f78` | Agora | MASTER + DEEP-WEB |
| Agora App ID (استیجینگ/محیط دوم) | `3489b00d5d104a45a00513316a32d3e4` | Agora | MASTER + audit |
| PubNub Publish (پرود) | `pub-c-6878d382-5ae6-4494-9099-f930f938868b` | PubNub | MASTER |
| PubNub Subscribe (پرود) | `sub-c-a4abea84-9ca3-11ea-8e71-f2b83ac9263d` | PubNub | MASTER |
| PubNub Publish (محیط دوم) | `pub-c-c1276215-1562-4329-ad65-ba7889a6f6dc` | PubNub | MASTER + audit |
| PubNub Subscribe (محیط دوم) | `sub-c-0199cb66-9ec6-11ea-9123-e6a08f73ae22` | PubNub | MASTER + audit |
| PubNub Origin | `clubhouse.pubnubapi.com` | PubNub | MASTER |
| Giphy API Key (وب) | `SRLj4jEX3SL4TDpxmVyGKBR96NjFv4Nx` | Giphy | MASTER + audit |
| Marker.io Key | `6362b73aade6d7dd1975e893` | گزارش باگ درونصفحه | MASTER + audit |
| reCAPTCHA v3 Site Key (وب) | `6Lf8IJcsAAAAAHr6Puq4KiD0A7jnz0ndgJUihuN2` | reCAPTCHA | MASTER + audit |
| goliveUrl | `https://golive.clubhouse.com` (دامنههای `liveonjumbotron`/`talkisfun`) | استریم جدا | DEEP-WEB |
| branchUrl | `https://clubhouse.app.link/web-open` | Branch وب | DEEP-WEB |

## ۱-۳) Clubdeck v2.6.5 (Electron، app.asar)
| کلید | مقدار (verbatim) | سرویس | منبع |
|---|---|---|---|
| Agora App ID | `938de3e8055e42b281bb8c6f69c21f78` | Agora | MASTER + audit |
| PubNub Publish | `pub-c-6878d382-5ae6-4494-9099-f930f938868b` | PubNub | MASTER + audit |
| PubNub Subscribe | `sub-c-a4abea84-9ca3-11ea-8e71-f2b83ac9263d` | PubNub | MASTER + audit |
| PubNub Origin | `https://clubhouse.pubnub.com` | PubNub | MASTER |
| Amplitude API Key (تلمتری کلابدک، سروری `@amplitude/node`) | `37b8f15903f99f12e6167793e51386c7` | Amplitude | MASTER + audit |
| Giphy API Key (کلابدک) | `omgKVj9HV95WdRo8pbPvznWw0UqLPbdf` | Giphy | audit (renderer) — **جدید، در MASTER نیست** |
| ncrypt secret (هاردکد) | `ncrypt-js` | رمزنگاری profile.json | audit |

## ۱-۴) کلیدهای جدید خارج از MASTER (خلاصه)
| کلید | مقدار/وضعیت | منبع |
|---|---|---|
| Giphy کلابدک | `omgKVj9HV95WdRo8pbPvznWw0UqLPbdf` — در MASTER نبود | audit |
| reCAPTCHA اندروید | `6LcNAMYaAAAAAKDxm-jPPMrJvh_VTiWyWy4D9jp3` — در MASTER نبود | audit |
| Stripe pk_live/pk_test اندروید | فقط با «...» در audit ثبت؛ کامل نشده | audit |
| Firebase App ID کامل | `096237342636:android:c800b1b9e5ee70d1f8a409` (در بخش د MASTER بود، در جدول الف نه) | MASTER بخش د |
| PubNub استیجینگ دوم | دو کلید محیط دوم — در جدول وب MASTER بود | MASTER |
| Agora staging `3489b00d...` | در MASTER بود | MASTER |

## ۱-۵) اهداف منفی (تأییدشده — صفر مورد)
- AI: OpenAI/Anthropic/Gemini/DeepSeek/Mistral/Groq/Replicate/HuggingFace/OpenRouter — صفر کلید و صفر endpoint در هر سه کلاینت.
- الگوها: `sk-ant-/sk-proj-`، `AKIA`، `xoxb-`، `ghp_`، `BEGIN PRIVATE KEY`، Stripe secret، **Agora App Certificate**، OAuth client secret، توکن Instabug در APK، Giphy key در APK — صفر.
- بات خودمان: کلید AI ندارد؛ Agora CERT فقط از config/env (هرگز کامیت نشده). LiveKit: صفر ارجاع در کل پشته.
- Amplitude/Mixpanel در APK 26.12.08 حذف شدهاند (آنالیتیکس داخلی `com.clubhouse.analytics`).

## بخش ۲) امکانات و بخشهای کاربری به تفکیک کلاینت

## ۲-۱) اپ اندروید 26.12.08 — امکانات به تفکیک (منبع: DEEP-RN + endpoints_final)
| نام بخش | امکان | endpoint دقیق | متد | کلید | وضعیت در کلاینت ما |
|---|---|---|---|---|---|
| خانه/فید | فید، کشف، اکتیویتی، پیشنهاد فالو، who-viewed-you، پست/repost | get_feed_v3، get_discovery_feed، get_activities، expand_activities، get_suggested_follows_all/similar، get_profiles_who_viewed_you، get_user_photo_history، خانوادهٔ add/delete/boost_post | POST | CH | اکثراً داریم؛ who-viewed-you، photo history، پست/repost، similar نداریم |
| اتاق | ساخت/join/leave، استیج، میک، بلاک، بنر، ریپورت، incident | create/get/join/leave_channel، invite/uninvite/accept/reject_speaker_invite، add/remove_speaker، mute_speaker، mute_other_speakers، block_from_channel، remove_from_channel، update_channel_user_status، get/set/remove_channel_banner، update_channel_automod_setting، get_reportable_channels، create_incident، get_incident_categories، get_moderator_action_history، get_end_of_room_card، get_room_recap، get_welcome_room_conversation، get_suggested_speakers، get_host_banner_history، report_departed_speakers، preview_join_channel، surfer_join_channel | POST | CH | پایه داریم؛ end_channel، mute_other_speakers، reject_speaker_invite، set_chat_permission، set_web_listening_enabled، preview/surfer join، incident، recap، update_channel کامل نداریم |
| چت زندهٔ اتاق | پیام، لایک، واکنش ایموجی/صوتی/گیف/پولی | get/send/delete_channel_message، get_channel_message_likes، like/unlike، send_channel_reaction، send_channel_gif_reaction، get_available_reactions، create_react_context، get_paid_reactions_in_channel، send_paid_reaction_thanks، get_channel_shares | POST/GET | CH | پیام داریم؛ واکنش صوتی/گیف/پولی نداریم |
| دست بلند (Hand raise) | صف دست، تنظیمات، رد | get_handraise_queue، update_handraise_queue_setting، dismiss_handraise_request، change_handraise_settings | POST/GET | CH | داریم (change_handraise_settings نداریم) |
| دوستها | مخاطبین، فالو، cofollow، friend zone اپ | get_contacts، delete_contacts، resync_contacts، submit_contacts_for_verification، check_contact_verification، follow/unfollow/accept/ignore_follow، get_cofollows، get_mutual_cofollows، get_followers_to_follow، follow_multiple، add_friends، remove_follower | POST | CH | اکثراً داریم؛ cofollow و resync کامل نداریم؛ friend zone در اپ با این نام نیست |
| DM / Conversations | مکالمهٔ متنی/صوتی async، ریاکشن، ترد، سابسکریپشن | create/get_conversation(s)، get_archived_conversations، add/remove_conversation_member، add/remove_conversation_reaction، get_conversation_reactions/segments/members، add/delete_conversation_segment، get_conversation_summary، accept/block/hide_dm_conversation_request، get_dm_conversation_requests، search_dm_conversations، send/get_chat_message، update_last_read_message، update_member_can_reply، set_chat_permission، subscribe/unsubscribe_to_conversation، invite_to_conversation، post_to_house_chat | POST | CH | اکثراً داریم؛ add/remove_conversation_member، reactions مکالمه، subscribe، update_member_can_reply نداریم |
| Social Club (هاوس) | هاوس کامل: اعضا، waitlist، رویداد، guide، prompt، لینک | create/delete/get_social_club، get_social_club_members، search_social_club_members، join/leave_social_club، join/leave_social_club_waitlist، update_social_club_waitlist، get_social_club_waitlist، add_waitlist_question، invite_contact_to_social_club، invite_social_club، add/remove_social_club_member، create/delete_social_club_event، update_selected_event، get_social_club_event_rsvp_list، get_social_club_events، get_social_club_guide، set_social_club_guide، get_social_club_highlights_feed، get_social_club_link، get_social_club_prompt، get_social_club_recommendations، get_user_social_clubs، update_social_club_{description,name,photo,settings}، can_create_social_club، add_followers_to_social_club | POST | CH | اکثراً داریم؛ guide، prompt، recommendations، delete_social_club، update_selected_event، add_followers_to_social_club نداریم |
| Karma | داشبورد کارما، تیِرها | get_karma_details (+ مدلهای karmaScore/karmaTiers/KarmaTip/KarmaTierThreshold) | POST | CH | karmaSheet UI داریم؛ endpoint سیمکش نیست |
| مونتایز | کوین، ریاکشن پولی، paywall، پرداخت، درآمد سازنده | get_virtual_currencies، get_offerings، get_product_entitlement_mapping، get_customer، get_customer_center_config، post_receipt، post_redeem_web_purchase، post_paywall_events، update_paid_feature_eligibility، get_user_paid_features_configuration، refresh_purchases، earnings_transaction_history، start_stripe_connect_session، set_as_default_payment_method، get_amazon_receipt، accept_contributor_awards_terms | POST | CH | فقط earnings_dashboard داریم؛ بقیه نداریم |
| Clips | ساخت کلیپ، فید کلیپ، هایلایت | create_clip، get_my_clips_feed، get_highlights_feed، get_highlights، get_highlight، delete_highlight، get_highlight_share_targets، send_highlight_reaction، delete_share، disable_channel_clips، get_profile_highlights_feed | POST | CH | disable_channel_clips داریم؛ بقیه نداریم (کلیپسازی فقط موبایل) |
| Wave | سلام موجی | send_wave، accept_wave، cancel_wave، get_initiated_waves، get_received_waves (+suspend/unsuspend_waves) | POST/GET | CH | داریم |
| جستجو | سرچ کاربر/اتاق/هاوس، url preview | search، search_users، search_channel_users، search_room، search_social_club_members، search_user_social_clubs، search_dm_conversations، get_url_preview، clear_recent_searches | POST | CH | اکثراً داریم؛ search_channel_users/search_room/get_url_preview نداریم |
| نوتیف | اکتیویتی، نوتیف، انouncements | get_activities، expand_activities، update_notifications، update_follow_notifications، mute_notifications، get_user_announcement، get_comms_campaign | POST | CH | اکثراً داریم؛ announcement/campaign نداریم |
| پروفایل | پروفایل، badge، عکس، ناشناس | get_profile، get_profile_feed، get_profile_poll_feed، get_profile_replay_feed، get_user_badges، get_user_social_clubs، update_name/bio/username/photo/email/instagram_username/twitter_username/displayname، set_profile_photo، remove_photo، set_anonymous_status | POST | CH | اکثراً داریم؛ badges/social_clubs داریم؛ ناشناس و remove_photo نداریم |
| ریپلی | ریپلی کامل | join/leave_replay_channel، get_replays، get_replay_chunk، save/delete/hide_replay، hide_replay_from_profile، hide_self_from_replay_audience، update_replay_visibility، download_replay_audio، get_saved_replays، get_profile_replay_feed، get_channel_replayers | POST/GET | CH | داریم (update_replay_visibility و hide_replay_from_profile نداریم) |
| Custom Voice / Cue Cards | کلون صوتی کاربر، cue card | create_custom_voice، create_custom_voice_segment، check_create_custom_voice_progress، check_create_custom_voice_segment_progress، delete_custom_voice، get_custom_voice_opt_in، open_custom_voice_opt_in، has_custom_voice، create_custom_voice_response، get_cue_card_recommendations، report_cue_card_status | POST | CH | نداریم |
| احراز/حساب | SMS/پسورد/ریستور/ریزور | start/complete/resend/call_phone_number_auth، validate_phone_number، complete_password_auth، create_password، start_change_phone_number، start_lost_access، start_lost_password_access، auth_get/create_restore_credential، android_user_termination، add_email، update_email، suggest_username | POST | پری-ات/CH | اکثراً داریم؛ restore_credential، termination، change_phone نداریم |
| هایپرویو / سیستم | UI از سرور، invite، تشخیص | get_hyperview، get_logged_out_hyperview، get_invite_link_info، get_content_invite_info، get_unified_invite_link، get_group_suggested_invites، get_suggested_invites، invite_to_app(_and_channel)، join_eligibility، is_automatic_invites_enabled، update_user_capabilities | POST | پری-ات/CH | اکثراً نداریم |
| مکانیک اتاق | اتاق قدیمی House/Town | join_house، create_a_house، remove_from_house، post_town، channel-rating | POST | CH | نداریم (legacy) |

## ۲-۲) وباپ clubhouse.com — امکانات به تفکیک (منبع: DEEP-WEB)
| نام بخش | امکان | endpoint دقیق | متد | کلید | وضعیت در کلاینت ما |
|---|---|---|---|---|---|
| اتاق زنده وب | join/leave، ping، استیج، عنوان، واکنش، mic-queue | /web_api/join_channel، leave_channel، active_ping، become_speaker، set_channel_title، emoji_reaction، gif_reaction، audience_reply | POST | کوکی وب | join/leave/ping/title/emoji داریم؛ gif_reaction و audience_reply (وب) نداریم |
| ساخت اتاق وب | با اسکیمای کامل | /web_api/create_channel، get_create_channel_targets | POST | کوکی وب | create_channel داریم؛ targets نداریم |
| فید/پروفایل وب | فید، پروفایل، سرچ، edge stories، friend zone | /web_api/get_feed_v3، get_profile، search، get_edge_stories، get_friend_zone_match، follow | POST/GET | کوکی وب | فید/پروفایل/سرچ/follow داریم؛ edge_stories و friend_zone_match نداریم |
| ریپلی/کلیپ وب | پخش ریپلی و هایلایت (public client) | /web_api/get_replay_channel/<id>، get_replay_channel_chunk/<id>/<chunk>، get_highlight/<id>/ | GET | هیچ (path param) | داریم از مسیر clubhouseapi؛ معادل وب نداریم |
| گست (بدون اکانت) | شنوندهٔ مهمان path-param | /web_api/guest_join_channel/<channel>/<guestId>/<expTime>، guest_active_ping/<guestUserId>/<channelId>/<guestId>/<expTime>، guest_leave_channel/<channelId>/<guestUserId>/<guestId>/<expTime>، record_guest_action_trails | POST | هیچ (public) | نداریم — بزرگترین فرصت |
| Replay وب | join/ping/leave با session | /web_api/get_replay_channel و chunk | GET | کوکی وب | معادل اپ داریم |
| پروفایل وب host-hub | داشبورد میزبان (مسیر پنهان) | صفحهٔ /host-hub (SSP گیتدار) | GET | کوکی وب | نداریم |
| DM/Convo وب | مکالمهٔ async صوتی (Convo Plus) | /web_api/get_conversations، get_conversation، get_conversation_unread_summary، create_conversation، update_conversation_title، delete_conversation، add/delete_conversation_segment، mark_conversation_segment_listened، send_conversation_emoji_reaction، ask_question_about_conversation، ask_question_about_me، get_invite_conversation | POST | کوکی وب | اکثراً داریم؛ unread_summary، update/delete_conversation، ask_question_* نداریم |
| هاوس وب | پیامهاوس با ارسال فعال، ترد، read، RSVP عمومی | /web_api/get_social_club، get_user_social_clubs، get_social_club_members، get/send_social_club_message، send_social_club_threaded_message، get_social_club_message_thread، send_social_club_message_emoji_reaction، update_last_read_social_club_message، /rsvp_social_club_event_from_invite، /join_social_club_from_invite | POST | کوکی وب/public | خواندن داریم؛ ارسال در وب رسمی فعال است ولی در upstream ما مرده گزارش شده (تعارض — UNVERIFIED کدام سمت) |
| auth وب | پیامکی وب با reCAPTCHA | /web_api/start/complete/resend_phone_number_web_auth | POST | پری-ات (web_rc_token) | نداریم (مسیر اپ داریم) |
| web_listener | شنوندهٔ وب با دعوتنامه | /web_api/web_listener_join/active_ping/leave | POST | recaptcha_token+session_id (+staff_token) | داریم (سروری) |
| تله‌متری وب | لاگ رفتار | /web_api/record_action_trails، record_guest_action_trails، POST /__log | POST | هیچ/کوکی | record_action_trails داریم؛ __log نداریم |
| دعوتنامه وب | خانوادهٔ invite + Convo Beta | /redeem_invite_link (JOIN_CONVO_BETA)، get_invite_conversation | POST | هیچ/کوکی | نداریم |
| خروج وب | logout | /api/logout | POST | کوکی وب | نداریم (اپ داریم) |
| Karma | — | هیچ — صفر match در باندل وب؛ /karma ریدایرکت به support | — | — | در وب رسمی وجود ندارد |

## ۲-۳) Clubdeck 2.6.5 (کلابدک) — امکانات به تفکیک (منبع: audit؛ ۲۶۱ روت API و ~۲۳۰ کانال IPC)
| نام بخش | امکان | endpoint/کانال | متد | کلید | وضعیت در کلاینت ما |
|---|---|---|---|---|---|
| احراز | initClubhouse، requestMobileAuth، completeMobileAuth، logout | کانالهای IPC + Authorization: Token | — | توکن plaintext profile.json | مسیر اپ داریم |
| اتاق | joinChannel، sendChannelMessage و کنشهای اتاق | کانالهای IPC → ۲۶۱ روت clubhouseapi | POST | CH | اکثراً داریم |
| هاوس | تمام عملیات Social Club، createClub/deleteClub/addClubAdmin | IPC + routes | POST | CH | اکثراً داریم |
| ریپلی | saveReplay، downloadReplayAudio، getReplayChunk | IPC + routes | POST/GET | CH | داریم |
| چت | sendChatMessage، بلاک/آنبلاک، followUser | IPC + routes | POST | CH | داریم |
| آپدیت | checkForUpdate، generic provider | https://www.clubdeck.app/release/ | GET | هیچ | — (کلابدک) |
| تلمتری | Amplitude سروری با کلید هاردکد | — | — | `37b8f15903f99f12e6167793e51386c7` | — |
| Giphy | GIF دروناتاق | GiphyFetch با کلید هاردکد | GET | `omgKVj9HV95WdRo8pbPvznWw0UqLPbdf` | واکنش GIF نداریم |
| ضدمیتام | چک issuer گواهی + سوییچ UA بین clubhouse/android و CFNetwork iOS | — | — | — | UA جعلی میکنیم |

نکتهٔ امنیتی کلابدک (audit): nodeIntegration:true + contextIsolation:false + remote فعال (بحرانی)؛ توکنها plaintext در profile.json (بحرانی)؛ اینها ایراد کلابدک است، نه الگو برای ما.

## بخش ۳) endpointهای کامل — جدول یکتا (534 ردیف)

قراردادها: متد پیشفرض همهٔ API اپ کلابهاوس **POST** است؛ اعضای GET_ONLY سرور ما با GET زده میشوند (ستون متد). «CH» = توکن کاربر کلابهاوس (X-CH-Token/X-CH-UID/X-CH-DeviceId). «LOCAL» = مسیرهای سرور خودمان روی jacobradio.cv. ستون وضعیت از ENDPOINTS-FULL آمده: **داریم** = در UI ما مصرف میشود، **ناقص/مرده** = بند ب، **نداریم** = بند ج (غایب در UI ما)، **—** = خارج از این طبقهبندی (فقط در منبع دیگری دیده شده).
نکتهٔ صداقت: ۱۱۰ نام از ۳۶۵ رشتهٔ بومی (RN-365) به محکم قراردادی «endpoint-گونه» نیستند و به احتمال زیاد رشتهٔ UI/فیلد اند (مثل `search_button`) — در جدول با علامت ⚠️ مشخص شده‌اند؛ UNVERIFIED تا decompile دقیق متد.

| Endpoint | متد | کلید | منبع | وضعیت در کلاینت ما |
|---|---|---|---|---|
| accept_contributor_awards_terms | POST | CH | RN-365 | — |
| accept_dm_conversation_request | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| accept_follow | POST | CH | RN-365 | — |
| accept_speaker_invite | POST | CH | RN-365 | — |
| accept_suggestion | POST | CH | RN-365 | — ⚠️ |
| accept_wave | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| add_age | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| add_channel_link | POST | CH | RN-365 | — |
| add_comment | POST | CH | RN-365 | — ⚠️ |
| add_conversation_members | POST | CH | RN-365 | — |
| add_conversation_reaction | POST | CH | RN-365 | — |
| add_conversation_segment | POST | CH | RN-365+DEEP-WEB | — |
| add_email | POST | CH | RN-365 | — ⚠️ |
| add_feature | POST | CH | RN-365 | — ⚠️ |
| add_followers_to_social_club | POST | CH | RN-365 | — |
| add_friends | POST | CH | RN-365 | — ⚠️ |
| add_guests_selected | POST | CH | RN-365 | — |
| add_link | POST | CH | RN-365 | — ⚠️ |
| add_member | POST | CH | RN-365 | — ⚠️ |
| add_members | POST | CH | RN-365 | — ⚠️ |
| add_new_account | POST | CH | RN-365 | — ⚠️ |
| add_pairwise_interest | POST | CH | RN-365 | — ⚠️ |
| add_social_club_member | POST | CH | RN-365 | — |
| add_speaker | POST | CH | RN-365 | — |
| add_waitlist_question | POST | CH | RN-365 | — |
| audience_reply | POST | CH | RN-365+DEEP-WEB | — |
| block_dm_conversation_request | POST | CH | RN-365 | — |
| block_from_channel | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| create_a_house | POST | CH | RN-365 | — |
| create_channel | POST | CH | RN-365+ENDPOINTS-FULL+DEEP-WEB | داریم |
| create_channel_user_poll | POST | CH | RN-365 | — |
| create_clip | POST | CH | RN-365 | — |
| create_conversation | POST | CH | RN-365+DEEP-WEB | — |
| create_custom_voice | POST | CH | RN-365 | — |
| create_custom_voice_segment | POST | CH | RN-365 | — |
| create_datetime | POST | CH | RN-365 | — ⚠️ |
| create_incident | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| create_password | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| create_poll | POST | CH | RN-365 | — ⚠️ |
| create_react_context | POST | CH | RN-365 | — |
| create_request | POST | CH | RN-365 | — ⚠️ |
| create_rooms_permission | POST | CH | RN-365 | — ⚠️ |
| create_social_club | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| create_social_club_event | POST | CH | RN-365+ENDPOINTS-FULL | ناقص/مرده (بند ب) |
| delete_channel_message | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| delete_contacts | POST | CH | RN-365 | — |
| delete_conversation | POST | CH | RN-365+DEEP-WEB | — |
| delete_conversation_segment | POST | CH | RN-365+ENDPOINTS-FULL+DEEP-WEB | داریم |
| delete_custom_voice | POST | CH | RN-365 | — |
| delete_highlight | POST | CH | RN-365 | — |
| delete_replay | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| delete_share | POST | CH | RN-365 | — |
| delete_social_club | POST | CH | RN-365 | — |
| delete_social_club_event | POST | CH | RN-365 | — |
| dismiss_handraise_request | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| fetch_policy | POST | CH | RN-365 | — ⚠️ |
| fetch_time | POST | CH | RN-365 | — ⚠️ |
| fetch_token | POST | CH | RN-365 | — |
| get_account_settings | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_activities | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_amazon_receipt | POST | CH | RN-365 | — |
| get_archived_conversations | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_available_reactions | POST | CH | RN-365 | — |
| get_blocked_users | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_channel | GET | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_channel_audience | POST | CH | RN-365 | — |
| get_channel_banner | POST | CH | RN-365 | — |
| get_channel_message_likes | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_channel_messages | GET | CH | RN-365+ENDPOINTS-FULL+DEEP-WEB | داریم |
| get_channel_replayers | GET | CH | RN-365 | — |
| get_channel_shares | POST | CH | RN-365 | — |
| get_channel_user_poll | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_chat | POST | CH | RN-365 | — |
| get_chat_bar | POST | CH | RN-365 | — |
| get_chat_messages | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_chats | GET | CH | RN-365 | — |
| get_cofollows | POST | CH | RN-365 | — |
| get_comms_campaign | POST | CH | RN-365 | — |
| get_content_invite_info | POST | CH | RN-365 | — |
| get_conversation | POST | CH | RN-365+ENDPOINTS-FULL+DEEP-WEB | داریم |
| get_conversation_members | POST | CH | RN-365 | — |
| get_conversation_reactions | POST | CH | RN-365 | — |
| get_conversation_segments | POST | CH | RN-365 | — |
| get_conversation_summary | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_conversations | POST | CH | RN-365+ENDPOINTS-FULL+DEEP-WEB | داریم |
| get_create_channel_targets | POST | CH | RN-365+DEEP-WEB | — |
| get_cue_card_recommendations | POST | CH | RN-365 | — |
| get_current_location | POST | CH | RN-365 | — |
| get_custom_voice_opt_in | POST | CH | RN-365 | — |
| get_customer | POST | CH | RN-365 | — |
| get_customer_center_config | POST | CH | RN-365 | — |
| get_discovery_feed | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_dm_conversation_requests | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_end_of_room_card | POST | CH | RN-365 | — |
| get_feed_v3 | POST | CH | RN-365 | — |
| get_followers | GET | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_followers_to_follow | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_group_suggested_invites | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_handraise_queue | GET | CH | RN-365+ENDPOINTS-FULL | ناقص/مرده (بند ب) |
| get_highlight | GET | CH | RN-365+DEEP-WEB | — |
| get_highlight_share_targets | POST | CH | RN-365 | — |
| get_highlights | POST | CH | RN-365 | — |
| get_highlights_feed | POST | CH | RN-365 | — |
| get_host_banner_history | POST | CH | RN-365 | — |
| get_hyperview | POST | CH | RN-365 | — |
| get_incident_categories | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| get_initiated_waves | GET | CH | RN-365 | — |
| get_invite_link | POST | CH | RN-365 | — |
| get_invite_link_info | POST | CH | RN-365 | — |
| get_karma_details | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| get_language_preferences | GET | CH | RN-365+ENDPOINTS-FULL | ناقص/مرده (بند ب) |
| get_last_activity_feature_id | POST | CH | RN-365 | — ⚠️ |
| get_logged_out_hyperview | POST | CH | RN-365 | — |
| get_moderator_action_history | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| get_mutual_cofollows | POST | CH | RN-365 | — |
| get_my_clips_feed | POST | CH | RN-365 | — |
| get_offerings | POST | CH | RN-365 | — |
| get_paid_reactions_in_channel | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| get_product_entitlement_mapping | POST | CH | RN-365 | — |
| get_profile | POST | CH | RN-365+ENDPOINTS-FULL+DEEP-WEB | داریم |
| get_profile_feed | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_profile_highlights_feed | POST | CH | RN-365 | — |
| get_profile_poll_feed | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_profile_replay_feed | GET | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_profiles_who_viewed_you | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| get_prompt | POST | CH | RN-365 | — |
| get_received_waves | GET | CH | RN-365 | — |
| get_replay_chunk | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_replays | GET | CH | RN-365+ENDPOINTS-FULL | ناقص/مرده (بند ب) |
| get_reportable_channels | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| get_room_recap | POST | CH | RN-365 | — |
| get_saved_replays | GET | CH | RN-365 | — |
| get_settings | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_social_club | POST | CH | RN-365+ENDPOINTS-FULL+DEEP-WEB | داریم |
| get_social_club_event_rsvp_list | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_social_club_events | POST | CH | RN-365+ENDPOINTS-FULL | ناقص/مرده (بند ب) |
| get_social_club_guide | POST | CH | RN-365 | — |
| get_social_club_highlights_feed | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_social_club_link | POST | CH | RN-365 | — |
| get_social_club_members | POST | CH | RN-365+ENDPOINTS-FULL+DEEP-WEB | داریم |
| get_social_club_prompt | POST | CH | RN-365 | — |
| get_social_club_recommendations | POST | CH | RN-365 | — |
| get_social_club_waitlist | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_started_login_button | POST | پری-ات | RN-365 | — |
| get_suggested_follows_all | POST | CH | RN-365 | — |
| get_suggested_follows_similar | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| get_suggested_invites | POST | CH | RN-365 | — |
| get_suggested_speakers | POST | CH | RN-365 | — |
| get_unified_invite_link | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_url_preview | POST | CH | RN-365 | — |
| get_user_announcement | POST | CH | RN-365 | — |
| get_user_badges | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| get_user_photo_history | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| get_user_profiles | POST | CH | RN-365 | — |
| get_user_social_clubs | POST | CH | RN-365+ENDPOINTS-FULL+DEEP-WEB | داریم |
| get_user_social_graph | POST | CH | RN-365 | — |
| get_virtual_currencies | POST | CH | RN-365 | — |
| get_welcome_room_conversation | POST | CH | RN-365 | — |
| hide_channel | POST | CH | RN-365 | — |
| hide_close_button | POST | CH | RN-365 | — ⚠️ |
| hide_conversation | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| hide_dm_conversation_request | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| hide_from_audience | POST | CH | RN-365 | — |
| hide_moderator_indicator | POST | CH | RN-365 | — ⚠️ |
| hide_nsfw | POST | CH | RN-365 | — |
| hide_password_duration | POST | CH | RN-365 | — ⚠️ |
| hide_replay | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| hide_replay_from_profile | POST | CH | RN-365 | — |
| hide_self_from_replay_audience | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| invite_code | POST | CH | RN-365+DEEP-WEB | — ⚠️ |
| invite_contact_to_social_club | POST | CH | RN-365 | — |
| invite_friend | POST | CH | RN-365 | — ⚠️ |
| invite_friend_prompt | POST | CH | RN-365 | — ⚠️ |
| invite_friend_tap | POST | CH | RN-365 | — ⚠️ |
| invite_link | POST | CH | RN-365 | — ⚠️ |
| invite_only | POST | CH | RN-365 | — ⚠️ |
| invite_reminder_send_success | POST | CH | RN-365 | — ⚠️ |
| invite_send_success | POST | CH | RN-365 | — ⚠️ |
| invite_social_club | POST | CH | RN-365 | — |
| invite_speaker | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| invite_text | POST | CH | RN-365 | — ⚠️ |
| invite_to_app | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| invite_to_app_and_channel | POST | CH | RN-365 | — |
| invite_to_channel | POST | CH | RN-365 | — |
| invite_to_conversation | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| invite_to_existing_channel | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| invite_to_stage | POST | CH | RN-365 | — |
| invite_toggle_available | POST | CH | RN-365 | — ⚠️ |
| invite_url | POST | CH | RN-365 | — ⚠️ |
| join_channel | POST | CH | RN-365+ENDPOINTS-FULL+DEEP-WEB | داریم |
| join_club | POST | CH | RN-365 | — ⚠️ |
| join_eligibility | POST | CH | RN-365 | — |
| join_house | POST | CH | RN-365 | — |
| join_rejected | POST | CH | RN-365 | — ⚠️ |
| join_replay_channel | POST | CH | RN-365 | — |
| join_request | POST | CH | RN-365 | — ⚠️ |
| join_social_club | POST | CH | RN-365 | — |
| join_social_club_waitlist | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| join_waitlist | POST | CH | RN-365+ENDPOINTS-FULL | ناقص/مرده (بند ب) |
| join_waitlist_with_question | POST | CH | RN-365 | — |
| leave_button | POST | CH | RN-365 | — ⚠️ |
| leave_channel | POST | CH | RN-365+ENDPOINTS-FULL+DEEP-WEB | داریم |
| leave_reason | POST | CH | RN-365 | — ⚠️ |
| leave_replay_channel | POST | CH | RN-365 | — |
| leave_social_club | POST | CH | RN-365 | — |
| leave_social_club_waitlist | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| mute_audio | POST | CH | RN-365 | — ⚠️ |
| mute_notifications | POST | CH | RN-365 | — ⚠️ |
| mute_other_speakers | POST | CH | RN-365 | — |
| mute_others | POST | CH | RN-365 | — |
| mute_speaker | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| post_attributes | POST | CH | RN-365 | — |
| post_auth_completion_metrics | POST | CH | RN-365 | — |
| post_context | POST | CH | RN-365 | — ⚠️ |
| post_create_support_ticket | POST | CH | RN-365 | — |
| post_diagnostics | POST | CH | RN-365 | — |
| post_logout_redirect_uri | POST | CH | RN-365 | — ⚠️ |
| post_onboarding_url | POST | CH | RN-365 | — ⚠️ |
| post_paywall_events | POST | CH | RN-365 | — |
| post_receipt | POST | CH | RN-365 | — |
| post_redeem_web_purchase | POST | CH | RN-365 | — |
| post_removal_screen | POST | CH | RN-365 | — ⚠️ |
| post_to_house_chat | POST | CH | RN-365 | — |
| post_town | POST | CH | RN-365 | — |
| reject_speaker_invite | POST | CH | RN-365 | — |
| reject_suggestion | POST | CH | RN-365 | — |
| remove_channel_banner | POST | CH | RN-365 | — |
| remove_channel_link | POST | CH | RN-365 | — |
| remove_channel_user_poll | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| remove_chat_member | POST | CH | RN-365 | — |
| remove_conversation_member | POST | CH | RN-365 | — |
| remove_conversation_reaction | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| remove_follower | POST | CH | RN-365 | — ⚠️ |
| remove_from_channel | POST | CH | RN-365 | — |
| remove_from_house | POST | CH | RN-365 | — |
| remove_link | POST | CH | RN-365 | — |
| remove_pairwise_interest | POST | CH | RN-365 | — |
| remove_photo | POST | CH | RN-365 | — |
| remove_red_eye | POST | CH | RN-365 | — ⚠️ |
| remove_social_club_member | POST | CH | RN-365 | — |
| remove_speaker | POST | CH | RN-365 | — |
| report_categories_fetched_time | POST | CH | RN-365 | — ⚠️ |
| report_cue_card_status | POST | CH | RN-365 | — |
| report_departed_speakers | POST | CH | RN-365 | — |
| report_id | POST | CH | RN-365 | — ⚠️ |
| report_speaker_mute_state | POST | CH | RN-365 | — |
| report_title | POST | CH | RN-365 | — ⚠️ |
| save_for_future_use | POST | CH | RN-365 | — ⚠️ |
| save_non_transition_alpha | POST | CH | RN-365 | — ⚠️ |
| save_replay | POST | CH | RN-365 | — |
| save_replay_subtext | POST | CH | RN-365 | — ⚠️ |
| search_badge | POST | CH | RN-365 | — ⚠️ |
| search_bar | POST | CH | RN-365 | — ⚠️ |
| search_button | POST | CH | RN-365 | — ⚠️ |
| search_channel_users | POST | CH | RN-365 | — ⚠️ |
| search_close_btn | POST | CH | RN-365 | — ⚠️ |
| search_dm_conversations | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| search_edit_frame | POST | CH | RN-365 | — ⚠️ |
| search_features | POST | CH | RN-365 | — ⚠️ |
| search_go_btn | POST | CH | RN-365 | — ⚠️ |
| search_initiated | POST | CH | RN-365 | — ⚠️ |
| search_mag_icon | POST | CH | RN-365 | — ⚠️ |
| search_menu_title | POST | CH | RN-365 | — ⚠️ |
| search_more | POST | CH | RN-365 | — ⚠️ |
| search_plate | POST | CH | RN-365 | — ⚠️ |
| search_query | POST | CH | RN-365 | — ⚠️ |
| search_results | POST | CH | RN-365 | — ⚠️ |
| search_room | POST | CH | RN-365 | — ⚠️ |
| search_social_club_members | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| search_src_text | POST | CH | RN-365 | — ⚠️ |
| search_user_social_clubs | POST | CH | RN-365 | — ⚠️ |
| search_users | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| search_voice_btn | POST | CH | RN-365 | — ⚠️ |
| send_channel_message | POST | CH | RN-365+ENDPOINTS-FULL+DEEP-WEB | داریم |
| send_channel_reaction | POST | CH | RN-365 | — |
| send_chat_message | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| send_error | POST | CH | RN-365 | — ⚠️ |
| send_event | POST | CH | RN-365 | — ⚠️ |
| send_highlight_reaction | POST | CH | RN-365 | — |
| send_legacy_apm_session | POST | CH | RN-365 | — ⚠️ |
| send_paid_reaction_thanks | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| send_thanks_education_dismissed | POST | CH | RN-365 | — ⚠️ |
| send_to_friend | POST | CH | RN-365 | — ⚠️ |
| send_wave | POST | CH | RN-365 | — |
| set_anonymous_status | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| set_as_default_payment_method | POST | CH | RN-365 | — |
| set_channel_banner | POST | CH | RN-365+ENDPOINTS-FULL | ناقص/مرده (بند ب) |
| set_channel_title | POST | CH | RN-365+ENDPOINTS-FULL+DEEP-WEB | داریم |
| set_chat_permission | POST | CH | RN-365 | — |
| set_launch_cards | POST | CH | RN-365 | — ⚠️ |
| set_profile_photo | POST | CH | RN-365 | — |
| set_social_club_guide | POST | CH | RN-365 | — |
| set_time | POST | CH | RN-365 | — ⚠️ |
| set_web_listening_enabled | POST | CH | RN-365 | — |
| start_activity | POST | CH | RN-365 | — ⚠️ |
| start_age_verification | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| start_change_phone_number | POST | CH | RN-365 | — |
| start_cursor | POST | CH | RN-365 | — ⚠️ |
| start_inside | POST | CH | RN-365 | — ⚠️ |
| start_lost_access | POST | CH | RN-365 | — ⚠️ |
| start_lost_password_access | POST | CH | RN-365 | — |
| start_message_id | POST | CH | RN-365 | — ⚠️ |
| start_ms | POST | CH | RN-365 | — ⚠️ |
| start_not_allowed | POST | CH | RN-365 | — ⚠️ |
| start_offset_ms | POST | CH | RN-365 | — ⚠️ |
| start_phone_number_auth | POST | پری-ات | RN-365+ENDPOINTS-FULL | داریم |
| start_service | POST | CH | RN-365 | — ⚠️ |
| start_stripe_connect_session | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| start_time | POST | CH | RN-365 | — ⚠️ |
| start_time_ms | POST | CH | RN-365 | — ⚠️ |
| start_time_mu | POST | CH | RN-365 | — ⚠️ |
| start_time_stamp_mu | POST | CH | RN-365 | — ⚠️ |
| start_timestamp | POST | CH | RN-365 | — ⚠️ |
| start_timestamp_micro | POST | CH | RN-365 | — ⚠️ |
| start_timestamp_ms | POST | CH | RN-365 | — ⚠️ |
| start_type | POST | CH | RN-365 | — ⚠️ |
| stop_reason | POST | CH | RN-365 | — ⚠️ |
| stop_service | POST | CH | RN-365 | — ⚠️ |
| subscribe_key | POST | CH | RN-365 | — ⚠️ |
| subscribe_to_conversation | POST | CH | RN-365 | — |
| uninvite_speaker | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| unsubscribe_detected_at | POST | CH | RN-365 | — ⚠️ |
| unsubscribe_from_conversation | POST | CH | RN-365 | — |
| update_badge | POST | CH | RN-365 | — ⚠️ |
| update_bio | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| update_channel_automod_setting | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| update_channel_image | POST | CH | RN-365 | — |
| update_channel_links | POST | CH | RN-365 | — |
| update_channel_user_status | POST | CH | RN-365 | — |
| update_contact_upload_status | POST | CH | RN-365 | — |
| update_conversation_title | POST | CH | RN-365+DEEP-WEB | — |
| update_datetime | POST | CH | RN-365 | — ⚠️ |
| update_displayname | POST | CH | RN-365 | — ⚠️ |
| update_email | POST | CH | RN-365 | — ⚠️ |
| update_follow_notifications | POST | CH | RN-365 | — ⚠️ |
| update_handraise_queue_setting | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| update_instagram_username | POST | CH | RN-365 | — ⚠️ |
| update_language_preferences | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| update_last_read_message | POST | CH | RN-365 | — |
| update_member_can_reply | POST | CH | RN-365 | — |
| update_microphone_enabled | POST | CH | RN-365 | — |
| update_name | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| update_notifications | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| update_nsfw_status | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| update_num_cofollows | POST | CH | RN-365 | — ⚠️ |
| update_paid_feature_eligibility | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| update_photo | POST | CH | RN-365 | — |
| update_poll_visibility | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| update_replay_visibility | POST | CH | RN-365 | — |
| update_selected_event | POST | CH | RN-365 | — |
| update_social_club_description | POST | CH | RN-365 | — |
| update_social_club_name | POST | CH | RN-365 | — |
| update_social_club_photo | POST | CH | RN-365 | — |
| update_social_club_settings | POST | CH | RN-365 | — |
| update_social_club_waitlist | POST | CH | RN-365 | — |
| update_speaker_call_status | POST | CH | RN-365 | — |
| update_time_ms | POST | CH | RN-365 | — ⚠️ |
| update_twitter_username | POST | CH | RN-365 | — ⚠️ |
| update_user_capabilities | POST | CH | RN-365 | — |
| update_user_highlights_setting | POST | CH | RN-365+ENDPOINTS-FULL | نداریم (بند ج) |
| update_username | POST | CH | RN-365+ENDPOINTS-FULL | داریم |
| update_warning_description | POST | CH | RN-365 | — ⚠️ |
| update_warning_ignore | POST | CH | RN-365 | — ⚠️ |
| update_warning_title | POST | CH | RN-365 | — ⚠️ |
| update_warning_update | POST | CH | RN-365 | — ⚠️ |
| complete_phone_number_auth | POST | پری-ات | ENDPOINTS-FULL | داریم |
| resend_phone_number_auth | POST | پری-ات | ENDPOINTS-FULL | داریم |
| call_phone_number_auth | POST | پری-ات | ENDPOINTS-FULL | داریم |
| validate_phone_number | POST | پری-ات | ENDPOINTS-FULL | داریم |
| complete_password_auth | POST | پری-ات | ENDPOINTS-FULL | داریم |
| complete_onboarding_step | POST | CH | ENDPOINTS-FULL | داریم |
| set_interests | POST | CH | ENDPOINTS-FULL | داریم |
| refresh_token | POST | CH | ENDPOINTS-FULL | داریم |
| logout | POST | CH | ENDPOINTS-FULL | داریم |
| deactivate_account | POST | CH | ENDPOINTS-FULL | داریم |
| suggest_username | POST | CH | ENDPOINTS-FULL | داریم |
| change_phone | POST | CH | ENDPOINTS-FULL | داریم |
| expand_activities | POST | CH | ENDPOINTS-FULL | داریم |
| follow_multiple | POST | CH | ENDPOINTS-FULL | داریم |
| clear_recent_searches | POST | CH | ENDPOINTS-FULL | داریم |
| record_action_trails | POST | CH | ENDPOINTS-FULL+DEEP-WEB | داریم |
| record_external_channel_share | POST | CH | ENDPOINTS-FULL | داریم |
| check_for_update | POST | CH | ENDPOINTS-FULL | داریم |
| get_recent_channels_speakers | GET | CH | ENDPOINTS-FULL | ناقص/مرده (بند ب) |
| active_ping | POST | CH | ENDPOINTS-FULL+DEEP-WEB | داریم |
| check_channel_link | POST | CH | ENDPOINTS-FULL | داریم |
| disable_channel_clips | POST | CH | ENDPOINTS-FULL+DEEP-WEB | داریم |
| become_speaker | POST | CH | ENDPOINTS-FULL+DEEP-WEB | داریم |
| make_moderator | POST | CH | ENDPOINTS-FULL | داریم |
| submit_channel_user_poll_vote | POST | CH | ENDPOINTS-FULL | داریم |
| report_channel | POST | CH | ENDPOINTS-FULL | داریم |
| report_user | POST | CH | ENDPOINTS-FULL | داریم |
| roomstats | POST | CH | ENDPOINTS-FULL | داریم |
| roomgame | POST | CH | ENDPOINTS-FULL | داریم |
| roombattle | POST | CH | ENDPOINTS-FULL | داریم |
| roomlink | POST | CH | ENDPOINTS-FULL | داریم |
| replay_active_ping | POST | CH | ENDPOINTS-FULL | داریم |
| add_replay | POST | CH | ENDPOINTS-FULL | داریم |
| disable_replay | POST | CH | ENDPOINTS-FULL | داریم |
| download_replay_audio | POST | CH | ENDPOINTS-FULL | داریم |
| rpclip | POST | CH | ENDPOINTS-FULL | داریم |
| clipjob | POST | CH | ENDPOINTS-FULL | داریم |
| clips | POST | CH | ENDPOINTS-FULL | داریم |
| get_following | GET | CH | ENDPOINTS-FULL | ناقص/مرده (بند ب) |
| get_contacts | POST | CH | ENDPOINTS-FULL | داریم |
| remove_all_contacts | POST | CH | ENDPOINTS-FULL | داریم |
| sync_contacts | POST | CH | ENDPOINTS-FULL | داریم |
| update_account | POST | CH | ENDPOINTS-FULL | داریم |
| user_ids | POST | CH | ENDPOINTS-FULL | داریم |
| mark_dm_conversation_request_as_seen | POST | CH | ENDPOINTS-FULL | داریم |
| mark_conversation_segment_listened | POST | CH | ENDPOINTS-FULL+DEEP-WEB | داریم |
| mark_conversation_as_read | POST | CH | ENDPOINTS-FULL | داریم |
| archive_chat | POST | CH | ENDPOINTS-FULL | داریم |
| send_conversation_emoji_reaction | POST | CH | ENDPOINTS-FULL+DEEP-WEB | داریم |
| update_conversation_request_mode | POST | CH | ENDPOINTS-FULL | داریم |
| get_clubs | POST | CH | ENDPOINTS-FULL | داریم |
| get_social_club_messages | POST | CH | ENDPOINTS-FULL+DEEP-WEB | داریم |
| get_social_club_message_thread | POST | CH | ENDPOINTS-FULL+DEEP-WEB | داریم |
| rsvp_social_club_event | POST | CH | ENDPOINTS-FULL | داریم |
| grant_social_club_invites | POST | CH | ENDPOINTS-FULL | داریم |
| set_social_club_num_member_invites | POST | CH | ENDPOINTS-FULL | داریم |
| update_social_club_highlight_visibility | POST | CH | ENDPOINTS-FULL | داریم |
| update_social_club_invite_settings | POST | CH | ENDPOINTS-FULL | داریم |
| update_social_club_is_membership_hidden | POST | CH | ENDPOINTS-FULL | داریم |
| set_social_club_question | POST | CH | ENDPOINTS-FULL | داریم |
| update_club_rules | POST | CH | ENDPOINTS-FULL | داریم |
| update_club_topics | POST | CH | ENDPOINTS-FULL | داریم |
| can_create_social_club | POST | CH | ENDPOINTS-FULL | داریم |
| reset_social_club_invite_link | POST | CH | ENDPOINTS-FULL | داریم |
| report_social_club | POST | CH | ENDPOINTS-FULL | داریم |
| join_social_club_lounge | POST | CH | ENDPOINTS-FULL | داریم |
| get_club_nominations | POST | CH | ENDPOINTS-FULL | داریم |
| create_chat | POST | CH | ENDPOINTS-FULL | داریم |
| search_users_to_invite_to_social_club | POST | CH | ENDPOINTS-FULL | داریم |
| earnings_dashboard | POST | CH | ENDPOINTS-FULL | داریم |
| follow_club | POST | CH | ENDPOINTS-FULL | ناقص/مرده (بند ب) |
| send_social_club_message | POST | CH | ENDPOINTS-FULL+DEEP-WEB | ناقص/مرده (بند ب) |
| react_social_club_message | POST | CH | ENDPOINTS-FULL | ناقص/مرده (بند ب) |
| reply_social_club_message | POST | CH | ENDPOINTS-FULL | ناقص/مرده (بند ب) |
| send_social_club_message_emoji_reaction | POST | CH | ENDPOINTS-FULL+DEEP-WEB | ناقص/مرده (بند ب) |
| delete_social_club_message | POST | CH | ENDPOINTS-FULL | ناقص/مرده (بند ب) |
| check_waitlist_status | POST | CH | ENDPOINTS-FULL | ناقص/مرده (بند ب) |
| get_club | POST | CH | ENDPOINTS-FULL | ناقص/مرده (بند ب) |
| get_mutual_follows | POST | CH | ENDPOINTS-FULL | ناقص/مرده (بند ب) |
| automod_undo_action | POST | CH | ENDPOINTS-FULL | نداریم (بند ج) |
| update_channel_highlights_setting | POST | CH | ENDPOINTS-FULL | نداریم (بند ج) |
| get_channel_reactions | GET | CH | ENDPOINTS-FULL | نداریم (بند ج) |
| get_events_for_club | POST | CH | ENDPOINTS-FULL | نداریم (بند ج) |
| ignore_suggested_follow | POST | CH | ENDPOINTS-FULL | نداریم (بند ج) |
| check_age_verification_status | POST | CH | ENDPOINTS-FULL | نداریم (بند ج) |
| resync_contacts | POST | CH | ENDPOINTS-FULL | نداریم (بند ج) |
| submit_contacts_for_verification | POST | CH | ENDPOINTS-FULL | نداریم (بند ج) |
| check_contact_verification | POST | CH | ENDPOINTS-FULL | نداریم (بند ج) |
| get_user_paid_features_configuration | POST | CH | ENDPOINTS-FULL | نداریم (بند ج) |
| refresh_purchases | POST | CH | ENDPOINTS-FULL | نداریم (بند ج) |
| earnings_transaction_history | POST | CH | ENDPOINTS-FULL | نداریم (بند ج) |
| me | POST | CH | DEEP-WEB | — |
| get_feed_v | POST | CH | DEEP-WEB | — |
| search | POST | CH | DEEP-WEB | — |
| emoji_reaction | POST | CH | DEEP-WEB | — |
| gif_reaction | POST | CH | DEEP-WEB | — |
| follow | POST | CH | DEEP-WEB | — |
| get_friend_zone_match | POST | CH | DEEP-WEB | — |
| get_edge_stories | GET | CH | DEEP-WEB | — |
| get_replay_channel | GET | CH | DEEP-WEB | — |
| get_conversation_unread_summary | GET | CH | DEEP-WEB | — |
| ask_question_about_conversation | POST | CH | DEEP-WEB | — |
| ask_question_about_me | POST | CH | DEEP-WEB | — |
| get_invite_conversation | POST | CH | DEEP-WEB | — |
| send_social_club_threaded_message | POST | CH | DEEP-WEB | — |
| update_last_read_social_club_message | POST | CH | DEEP-WEB | — |
| start_phone_number_web_auth | POST | پری-ات | DEEP-WEB | — |
| guest_join_channel | POST | CH | DEEP-WEB | — |
| guest_active_ping | POST | CH | DEEP-WEB | — |
| guest_leave_channel | POST | CH | DEEP-WEB | — |
| record_guest_action_trails | POST | CH | DEEP-WEB | — |
| web_listener_join | POST | CH | DEEP-WEB | — |
| web_listener_active_ping | POST | CH | DEEP-WEB | — |
| next_cursor | POST | CH | DEEP-WEB | — |
| username | POST | CH | DEEP-WEB | — |
| user_id | POST | CH | DEEP-WEB | — |
| query | POST | CH | DEEP-WEB | — |
| channel | POST | CH | DEEP-WEB | — |
| conversation_id | POST | CH | DEEP-WEB | — |
| social_club_slug | POST | CH | DEEP-WEB | — |
| social_club_id | POST | CH | DEEP-WEB | — |
| messages | POST | CH | DEEP-WEB | — |
| channel_web_listening_disabled | POST | CH | DEEP-WEB | — |
| handraise_permission | POST | CH | DEEP-WEB | — |
| platform | POST | CH | DEEP-WEB | — |
| source | POST | CH | DEEP-WEB | — |
| audio_format_type | POST | CH | DEEP-WEB | — |
| liveonjumbotron | POST | CH | DEEP-WEB | — |
| talkisfun | POST | CH | DEEP-WEB | — |
| session_id | POST | CH | DEEP-WEB | — |
| ch_fof_match | POST | CH | DEEP-WEB | — |
| conversation_subscription_limit | POST | CH | DEEP-WEB | — |
| is_replay_enabled | POST | CH | DEEP-WEB | — |
| /auth/request-code | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /auth/verify | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /auth/status | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /roomstats | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /roomgame | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /roombattle | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /roomlink | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /debate/log | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /debate/vote | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /stt/live | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /stt/live/end | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /stt/live/lines | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /stt/queue | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /stt/status | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /stt/transcript | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /rp/<uuid> | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /ra/<path> | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /rpmp3 | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /rpclip | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /clipjob | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /clips | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /dossier/api | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /img-proxy/<path> | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /resolve | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /diag | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /stats | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /registry | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /admin/op | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /keepalive-log | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /af/health | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /api/web_listener/session | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /api/web_listener/join | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /api/web_listener/leave | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /api/web_listener/state | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /api/compat | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |
| /healthz | GET/POST | — | LOCAL(ours) | LOCAL (سرور خودمان) |

## بخش ۴) فلگها و اسکیماها

## ۴-۱) فلگهای client-side اپ اندروید (DEEP-RN §۳ — نام دقیق از DEX)
ماژول `com.clubhouse.experimentation.ExperimentBehavior` + جدول محلی `experiments_table` + override دیباگ (`ExperimentationOverrideFragment`، `FEATURE_FLAG_OVERRIDE_PREF`، `EXPERIMENTATION_OVERRIDE_PREF`). اکثر فلگهای محصول ریموت میآیند (`features_flags`/`session_features_flags`).

| فلگ | موضوع |
|---|---|
| is_automod_enabled | اتوماد |
| is_channel_user_poll_enabled | نظرسنجی اتاق |
| is_chat_enabled | چت اتاق |
| is_live_replies_enabled | ریپلای زنده |
| is_public_channels_enabled | اتاقهای عمومی |
| is_handraise_enabled | دست بلند |
| is_speaker_actions_enabled | کنشهای گوینده |
| is_large_house_mode_enabled | هاوس بزرگ |
| is_web_listening_enabled | شنوندهٔ وب |
| are_highlights_enabled | هایلایتها |
| private_conversations_enabled | مکالمات خصوصی |
| message_requests_enabled | درخواست پیام |
| follower_requests_enabled | درخواست فالو |
| gifs_enabled | گیف |
| contact_upload_enabled | آپلود مخاطبین |
| proactive_reporting_enabled | گزارش فعال |
| is_automatic_invites_enabled | دعوت خودکار |
| app_verification_enabled | وریفای اپ |
| anon_screen_recording_blocker / set_anonymous_status | ناشناس |
| clips_fast_start | شروع سریع کلیپ |
| mobile_handoff_enabled | هندآف |
| external_surround_sound_enabled | صدای فراگیر |

## ۴-۲) فلگها و متغیرهای وباپ (DEEP-WEB §۴ + audit)
| مورد | مقدار/نام |
|---|---|
| NEXT_PUBLIC_* | `CH_API_BASE_URL, AGORA_KEY, PUBNUB_ORIGIN, PUBNUB_PUBLISH_KEY, PUBNUB_SUBSCRIBE_KEY, RECAPTCHA_SITE_KEY, GIPHY_API_KEY, MARKER_IO_KEY, CLUBHOUSE_BASE_URL, STATIC_ASSET_CDN_URL, IS_PROD, IS_STAGING, GCAL_EVENT_BASE_URL, DEFAULT_APP_INSTALL_LINK, PRIVACY_POLICY_URL, TOS_URL, TWITTER_USERNAME_BASE_URL, ZENDESK_HIDDEN_HOUSE_MEMBERSHIP_URL` |
| فلگهای دیباگ | `enableAuthApiBypass` (+`authApiOverrides[]` — پاسخ شبیهسازی شده بدون رفتن به سرور) و `enableMicPermissionBypass`؛ window با پیشوند `__ch_` (`__ch_actions`, `__ch_cache`, `__ch_recaptcha_v3`, `__ch_deeplink_subview`, `__ch_instant_hallway_snap_scroll`, ...) — در پرود فقط از devtools ست میشود؛ اثر سروری UNVERIFIED |
| staff_token | پارامتر اختیاری `web_listener_join/active_ping/leave` — مسیر پرسنلی؛ نحوهٔ تولید UNVERIFIED |
| buildId | `Y2QCsxqwmXMN-I_byRDW_` |
| error_codeهای لو رفته | `conversation_subscription_limit`, `channel_web_listening_disabled`, `web_listening_disabled` |

## ۴-۳) اسکیما و enumها (DEEP-WEB §۳)
- **اتاق/کانال:** `is_chat_enabled, is_replay_enabled, is_private, is_public_room, is_social_mode, is_explore_channel, is_nsfw, is_muted, is_speaker, is_moderator, is_handraise_enabled, is_handraise_available, is_replay_available, is_pinned_links_available, is_automatic_speaker_approval_available, is_guest_user, is_staff, is_topics_available, is_saved, is_rejoin, privacy_level (public/private/social_club)`
- **هاوس:** `is_club_admin, is_club_member, is_club_follower, is_club_pending_accept, is_pending_accept_club_rules, is_pending_member, is_member_only, is_founder, is_leader, is_event_creator, is_event_cohost, is_for_social_club_open`
- **کاربر/مکالمه:** `is_private_only, is_unread, is_requested, is_route_part_of_skip_web_xp`؛ meta پروفایل: `isGuestUser, hasProtectedProfile`؛ permissions: `canDm, canWave`؛ فالو: `following/not_following/requested`
- **enumها:** `handraise_permission`: `0=Disabled,1=All,2=FollowedBySpeakers,3=Members` · `platform`: `-1 Unknown,1 iOS,2 Android,4 Web` · `source`: `4 Profile,5 Channel,9 Search,13 Explore,14 Hallway,17 Activity,24 Backchannel,27 InAppToast,34 Replay,48 NavBar,49 SocialClub,60 EdgeStory,80 Conversation,90 PrivateConversation,91/92 AsyncBetaInvite,98 LiveRoomPreview` · `audio_format_type`: `MP4=1, WEBM=2` · privacy: `dm/friend/friend_of_friend/house` و `DM/FRIENDS_ONLY/FRIENDS_OF_FRIENDS/SOCIAL_CLUB_MEMBERS`
- **بدنهٔ create_channel (وب):** `social_club_id,is_chat_enabled,is_public_room,is_replay_enabled,is_private,is_social_mode,handraise_permission,user_ids[],topic_ids[],source,topic,link,privacy_level`
- **audience_reply:** `{channel, raise_hands, unraise_hands:!raise}` — مکانیزم mic-queue وب؛ `audience_reply` همان دست بلند وب است.
- **add_conversation_segment (multipart وب):** `conversation_id,audio_file,audio_format_type,client_segment_id,segment_batch_id,duration,attached_url`
- **RSVP enum:** `PENDING/ATTENDING/INTERESTED/DECLINED`
- **send_wave (قرارداد اپ):** `to_user_profile_id` + `wave_id:'👋'` + `source:19`
- **create_conversation:** `{source:14, user_ids, is_private:true}`

## ۴-۴) ثابتهای عددی و پیکربندی (DEEP-RN §۵)
PubNub presence timeout حداقل ۲۰ث · `CreateCustomVoiceResponse(timeoutSeconds=...)` · `NavigateToRecordPolling(timeoutSeconds=...)` · Sentry anr/traces timeout · `messageTimeoutHours`, `onlineTimeoutMinutes` · ۲۷۴ رشتهٔ timeout کامل در `/root/clubhouse-xapk/numeric_strings.txt`؛ نگاشت اعداد ۴+ رقمی به معنا UNVERIFIED.

## ۴-۵) فلگهای مرتبط با endpointهای بسته
- `set_channel_banner` → پاسخ سرور: «Feature flag is not enabled» (بلاک سمت CH؛ دکمه در UI ما باید تا رفع فلگ مخفی شود).
- گست وب: `guest_join_channel/<channel>/<guestId>/<expTime>` — هیچ توکن اکانتی نمیخواهد (کلاینت public + recaptcha).
- audit bypass: فلگهای `enableAuthApiBypass/enableMicPermissionBypass` فقط کلاینت را دور میزنند؛ نقشها سمت سرور کلابهاوس اعمال میشود (رسمی، ایراد نیست).

## بخش ۵) کلاینت خودمان (jacobradio.cv)

مبدأ: clubhouseUI-KEYMAP.md (بخش ج MASTER). عمده پیادهسازی موجود است؛ «وضعیت» از ENDPOINTS-FULL (الف/ب/ج) و ESCALATION-AUDIT.

| بخش UI | endpoint(ها) | کلید | وضعیت |
|---|---|---|---|
| /login (کد محلی SMS/ایمیل) | /auth/request-code, /auth/verify, /auth/status + start/complete/resend/call_phone_number_auth, validate_phone_number, complete_password_auth | هیچ (پری-ات) | داریم |
| آنبردینگ | complete_onboarding_step, set_interests, me, invite_to_app | CH | داریم |
| خانه / فید | me, get_feed_v3, get_discovery_feed, get_recent_channels_speakers, get_suggested_follows_all/_friends_only, get_activities, expand_activities, follow_multiple, get_followers_to_follow, check_for_update, record_action_trails | CH | داریم (get_recent_channels_speakers suspect؛ get_following مرده) |
| ساخت اتاق | create_channel, invite_to_existing_channel, get_channel | CH | داریم |
| اتاق صوتی (Agora) | join_channel + SDK لوکال AgoraRTC_N-4.20.0 | CH (AppID/rtc از پاسخ) | داریم |
| Realtime | PubNub هاردکد + PAM از pubnub_token پاسخ join | CH | داریم (فالبک polling) |
| چت اتاق | get_channel_messages, send/delete_channel_message, get_channel_message_likes, like/unlike, emoji_reaction, enable/disable_channel_messages, disable_channel_clips | CH | داریم؛ get_channel_reactions آماده (GET_ONLY) ولی UI صدا نمیزند — نیمه |
| نظرسنجی اتاق | get/create_channel_user_poll, submit_channel_user_poll_vote | CH | داریم؛ update_poll_visibility/remove_channel_user_poll نداریم |
| دست بلند | get_handraise_queue, update_handraise_queue_setting, dismiss_handraise_request | CH | داریم |
| مدیریت اتاق | become/invite/uninvite_speaker, make_moderator, mute_speaker, block_from_channel, make_channel_private/public, set_channel_title, add/remove_channel_link, report_channel/user, follow/unfollow/block/unblock, leave_channel, active_ping | CH | داریم؛ end_channel، mute_other_speakers، reject_speaker_invite، set_chat_permission، set_web_listening_enabled، update_channel (کامل)، preview/surfer join نداریم |
| بنر اتاق | set_channel_banner | CH | بلاک سمت CH (فلگ) — دکمه باید مخفی شود |
| بازی/جنگ/مناظره/آمار/لینک اتاق | /roomgame, /roombattle, /roomstats, /roomlink, /debate/* | هیچ/CH برای نوشتن | داریم (احراز اقدامها بعد از ESCALATION-AUDIT سمت سرور fail-closed شد) |
| رونویسی زنده | /stt/live, /stt/live/end, /stt/live/lines | هیچ (ASR محلی) | داریم |
| ریپلی | join/leave_replay_channel, replay_active_ping, get_replay_chunk, add/disable/delete_replay, save/unsave_replay, get_replays, get_saved_replays, get_channel_replayers, get_profile_replay_feed, hide_replay, hide_self_from_replay_audience, download_replay_audio | CH | داریم؛ رسانهٔ /rp /ra /rpmp3 /rpclip /clipjob /clips بیکلید (ffmpeg) — داریم |
| پروفایل | get_profile, get_profile_feed, get_profile_poll_feed, get_followers?user_id=, get_received/initiated_waves, send/cancel/suspend/unsuspend/accept_wave, get_user_badges, get_user_social_clubs, update_bio/name/username/account, upload/update_photo | CH | داریم؛ get_profiles_who_viewed_you، get_user_photo_history، set_anonymous_status، get_karma_details، وریفای سن نداریم |
| دوستان | get_contacts, remove_all_contacts, get_followers/following, follow/unfollow/accept/ignore_follow, search_users, search, clear_recent_searches | CH | داریم؛ get_following مرده (بند ب) |
| چت / DM | get_chats, get_chat_messages, get_conversations, get_conversation, get_conversation_summary, get_archived_conversations, search_dm_conversations, create_conversation, accept/hide_dm_conversation_request, mark_as_read/listened, add/delete_conversation_segment, send_conversation_emoji_reaction, archive_chat, hide_conversation, invite_to_conversation, enable/disable_message_requests | CH | داریم؛ ask_question_about_conversation/me (AI) و update_conversation_title، delete_conversation نداریم |
| هاوس (Social Club) | get_social_club, get_user_social_clubs, get_clubs, get_social_club_members/highlights_feed/messages/events/waitlist, join/leave_social_club, join_social_club_waitlist, approve/ignore_waitlist, search_members, rsvp_social_club_event, get_social_club_event_rsvp_list, report_social_club, update_social_club_*, pin_social_club | CH | داریم؛ پیامهاوس فقطخواندن (send_* مرده — بند ب)؛ create_social_club_event مرده؛ join_social_club_lounge در house-admin هست |
| پنل ادمین هاوس (house-admin.js) | add/remove_social_club_member, grant_social_club_invites, search_users_to_invite_to_social_club, get/send_social_club_message + thread, create_chat/send_chat_message/add-chat CRUD, can_create/create_social_club, get_unified_invite_link, upload/add_conversation_segment | CH + نقش ادمین | داریم (ارسال پیامهاوس ۴۰۴/dead) |
| رویدادها | get_social_club_events, edit/delete_social_club_event, rsvp | CH | ناقص (create مرده؛ کاتالوگ اغلب خالی) |
| نوتیف / اکتیویتی | get_activities, expand_activities, update_notifications, get_settings, get_language_preferences | CH | داریم؛ get_language_preferences مرده در upstream |
| جستجو / اکسپلور | search (limit_to_object_types چوکشده), get_discovery_feed, topics | CH | داریم؛ nearby و پست/repost نداریم |
| تنظیمات | get_account_settings, update_account, update_nsfw_status, enable/disable_message_requests, get_blocked_users, get_language_preferences, update_language_preferences, get_settings, check_for_update | CH | داریم |
| درآمد | earnings_dashboard | CH | فقط همین؛ کل بقیهٔ مونتایز نداریم |
| نشست همیشهزنده | me, refresh_token | CH | داریم |
| کارنامه (dossier) | /dossier/api, /api/get_profile | CH (فقط خودش) | داریم |
| زیرساخت UI | /img-proxy (d14u0p1qkech25.cloudfront.net)، /resolve، /af/health، /diag /stats /registry /admin/op | هیچ / CH_DIAG_TOKEN | داریم |
| شنوندهٔ وب رسمی (web_listener) | /api/web_listener/session, join, leave, state | COOKIE + CH_DIAG_TOKEN | داریم (ابزار سروری؛ کوکی CH_WEB_SESSION_FILE فعلاً غایب) |

## ۵-۱) وضعیت کلیدهای سرور خودمان (از MASTER د-۳)
| کلید | وضعیت |
|---|---|
| توکن کاربر CH | ⚠️ دارد؛ تست گره به رفع 503 لبه |
| تونل لبه (CH_UPSTREAM→3212 از 43.167.4.171) | ❌ 503 فعلی + بدون autossh |
| CH_DIAG_TOKEN | ✅ ست |
| email.env (SMTP) | ❌ غایب |
| کوکی CH_WEB_SESSION_FILE | ❌ غایب |
| Agora/Cert محلی، LiveKit | نیازی نیست (upstream / بلااستفاده) |

## ۵-۲) فرصتهای اتصال سریع (بدون کلید جدید)
1. **گست join بدون توکن (وب):** `guest_join_channel/...` — تماشای اتاق بدون لاگین؛ ما نداریم.
2. **AI روی کانورس:** `ask_question_about_conversation` / `ask_question_about_me` با همان توکن کاربر.
3. **واکنش GIF:** `gif_reaction` + کلید Giphy وب موجود — فقط UI لازم دارد؛ `get_channel_reactions` GET_ONLY آماده.
4. `end_channel` باید به roomEnded path اضافه شود (قبلاً اشتباهاً «داریم» ثبت شده بود — substring بود).
5. مخفی کردن دکمهٔ set_channel_banner و پاکسازی دکمههای dead از registry (follow_club، پیامهاوس ارسالی، waitlist عمومی، get_club).
6. قانون §۹ KB: قبل از هر افزودهٔ بند ج، پراب سبز/قرمز لازم است.

## شمارش نهایی
- **بخش ۱ — کلیدها:** ۱۲ اندروید + ۱۲ وب + ۷ کلابدک + ۶ ردیف جدید/خارج از MASTER + ۳ گروه اهداف منفی.
- **بخش ۲ — امکانات:** اپ اندروید ۱۸ ردیف بخش · وباپ ۱۴ ردیف · کلابدک ۸ ردیف = ۴۰ ردیف.
- **بخش ۳ — endpointها:** 534 نام یکتا = 365 (RN-365 بومی) ∪ 187 (ENDPOINTS-FULL) ∪ 73 (DEEP-WEB وب) + 36 مسیر LOCAL؛ 138 داریم · 19 ناقص/مرده (بند ب) · 31 نداریم (بند ج) · 36 LOCAL · 237 بدونطبقهبندی (—) · 111 با علامت ⚠️ (احتمالاً رشتهٔ UI، UNVERIFIED).
- **بخش ۴ — فلگها/اسکیما:** ۲۳ فلگ اندروید + ۱۸ NEXT_PUBLIC + ۲ فلگ دیباگ + staff_token + ۴ خانوادهٔ enum/schema + ثابتهای عددی.
- **بخش ۵ — کلاینت ما:** ۲۵ ردیف نقشهٔ بخش→endpoint + ۶ کلید سرور + ۶ فرصت اتصال.

---
# بخش ۶) شکافهای دور آخر شکار شکاف (audit-GAPS.md — 2026-12-25)

## اندروید (جدیدترین یافتهها)
- **Magical Room** — ماژول کامل `com/clubhouse/channels/ui/magicalroom/*`: چت، transcript قبلی، اکشنبار ناشناس، CTA دعوت — صفر match قبلی
- **Backchannel** بهعنوان UI مستقل (`fragment_backchannel_chat/members`)
- **کپشن/transcript کانورسیشن** (`TranscriptCaptionsKt`، معادل `ch_closed_captioning` وب) + Image Captioning on-device
- **Hallway Topics** (`HALLWAY_TOPIC_CARD/TAB`) + **Featured Moments** دیوار هاوس

## وب (غایب قبلاً)
- ۴ مسیر router: `/ch/convos`، `/ch/convos/private`، `/ch/houses`، `/beta/pwa`
- ۳ کلید تنظیمات کاربر: `ch_closed_captioning_preference`، `ch_convo_autoplay`، `ch_convo_playback_rate`
- `/web_api/web_listener_leave`

## کلابدک (۹۴ روت از ۲۶۱ غایب → ~۱۲ قابلیت)
- Topics کامل، لوکیشن هاوس + autocomplete، pinned chats، recurring rooms، کانالهای گیم (`channel_advance_game`)، create_permalink/share_channel، فلو نومینیشن کلاب، message requests، actionable notifications و…
- بدون endpoint: wallet connect، voice effects، transcription با otter.ai

## صفر یافت (تأیید منفی نهایی در هر سه آرتیفکت)
superfollow، wallpaper، avatar decoration، screen share، translation — هیچ رشتهای. countdown room هم مستقل تأیید نشد.

جزئیات و شواهد verbatim: /root/audit-GAPS.md و docs/audit-GAPS.md در ریپو


---

---
# پیوست ب — گزارش امنیتی سه کلاینت


# گزارش امنیتی سه کلاینت رسمی کلابهاوس — وب / اندروید / کلابدک

تاریخ: 2026-12-25 — اسکن ایستا و غیرتهاجمی (فقط GET عمومی، بدون لاگین، بدون ارسال درخواست مهاجمه). تفکیک واضح: ایراد امنیتی از سرویس رسمی. هر یافته: شدت + شاهد فایل/رشته. چیزی که تأییدنشده: UNVERIFIED.

## جدول خلاصه
| کلاینت | بحرانی | بالا | متوسط | کم/اطلاعاتی |
|---|---|---|---|---|
| وباپ clubhouse.com | ۰ | ۱ | ۶ | ۲ |
| اپ اندروید 26.12.08 | ۰ | ۰ | ۳ | ۳ |
| کلابدک 2.6.5 (Electron) | ۲ | ۱ | ۲ | — |

## مهم‌ترین یافته‌ها
1. 🔴 بحرانی (کلابدک): nodeIntegration:true + contextIsolation:false + remote module فعال → هر XSS در رندرر = اجرای کد کامل با دسترسی Node
2. 🔴 بحرانی (کلابدک): توکنهای access/refresh با writeFileSync plaintext در profile.json (رمزنگاری با کلید هاردکد "ncrypt-js" فقط یک نقطه)
3. 🟠 بالا (وباپ): فلگ enableAuthApiBypass درخواستها را با پاسخهای شبیهسازی شده authApiOverrides جایگزین میکند (بدون رفتن به سرور)؛ enableMicPermissionBypass فقط گیت UI مجوز میک را حذف میکند (دورزدن کامل مجوز OS نیست)
4. 🟠 بالا (کلابدک): ~۲۳۰ کانال ipcMain.handle شامل auth کامل اکانت + آپدیتر بدون publisherName روی Electron 12 EOL
5. 🟠 متوسط-بالا (اندروید): نبود cert pinning — CertificatePinner حاضر ولی صفر pin sha256 ثبتشده → MITM ممکن روی ترافیک API
6. 🟠 متوسط (اندروید): cleartext مجاز (NSC ناقص) + دیپلینک clubhouse:// جعلپذیر با ۱۵ فیلتر URI شامل auth-redirect/native-redirect
7. 🟠 متوسط (وباپ): CSP/HSTS/Permissions-Policy مفقود از پاسخهای واقعی (curl -I)؛ endpointهای بدون احراز: گست join فقط با recaptcha_token+session_id، redeem_invite_link فقط با invite_code؛ invite_code/deeplink_path جعلپذیر از __NEXT_DATA__
8. ⚪ کلیدهای هاردکد هر سه (Agora AppID، PubNub، Giphy، reCAPTCHA sitekey، Branch، Stripe pk) — عمومی سمتکاربر، secret سروری صفر

## مثبتها
اندروید: allowBackup=false، debuggable=false، providerها همه غیر-exported، بدون URL http واقعی. وباپ: XFO/nosniff/COOP موجود. کلابدک: پنجره فقط file:// لود میکند، ضدMITM با چک issuer گواهی.

## سرویس رسمی (ایراد نیست)
نقشها سمت سرور کلابهاوس اعمال میشود؛ فلگهای bypass فقط UI کلاینت را دور میزنند؛ endpointهای گست/دعوتنامه طراحی رسمی هستند.

## Limitations صادقانه
- اثر سروری bypassها و یکبارمصرف بودن invite_code: UNVERIFIED (فقط GET)
- لندینگهای fraternity در این نسخه آرتیفکتها یافت نشد (UNVERIFIED)
- DexGuard: obfuscation شدید؛ تحلیل منطق سطح روش ناممکن — محدود به string-pool/مرجع API
- Rawها: /tmp/chweb/ (وب)، /root/clubhouse-xapk/ (اندروید + manifest_decoded.xml و nsc_decoded.xml)، /root/rea3/clubdeck/out/*.decoded.js (کلابدک)

---
# گزارش اسکن امنیتی سمت کلاینت — clubhouse.com

**دامنه:** فقط حفرههای سمت کلاینت (آرتیفکتهای استاتیک Next.js در `/tmp/chweb/` + هدرهای GET واقعی سایت). buildId: `Y2QCsxqwmXMN-I_byRDW_`
**روش:** فقط GET عمومی، بدون لاگین، بدون ارسال درخواست مهاجمه به APIها. هیچ endpoint فعالی فقط با ارسال درخواست تست نشده — استفاده از کلمه «بدون احراز» یعنی «بدون هیچ توکن/پارامتر احراز در کد فراخوانی»، نه آزمون سرور.
**تاریخ:** ۲۵ دسامبر ۲۰۲۶

---

## ۱. فلگهای دیباگ bypass ( شدت: بالا )

فایل شواهد: `__next_static_chunks_29cw9s6i7492c.js`

- `enableAuthApiBypass:!1,enableMicPermissionBypass:!1,authApiOverrides:[]` — پیشفرض خاموش و ذخیرهشده در استور (`get enableAuthApiBypass(){return new d().get(...)}`)، پس از ریلود بازنشانی نمیشود.
- **چه چیزی دور زده میشود:**
  - `enableAuthApiBypass`: لایه API یک `bypass` دارد — `bypass({data,endpoint,method,params}){ if(!r.H.enableAuthApiBypass) return {bypass:!1}; ... r.H.authApiOverrides.find(r=>r.endpoint===t&&r.method===n ...)` — یعنی وقتی فعال باشد، درخواستهای API با «پاسخهای شبیهسازیشده» از `authApiOverrides` پاسخ داده میشوند و به سرور نمیرند (حالت کالکشن/دموی آفلاین).
  - `enableMicPermissionBypass`: همراه با `showMicScrim:!1` و `BETA_PROTOTYPE_DEFAULT_SETTINGS_OVERRIDES` فعال میشود — دور زدن گیت مجوز میکروفون در UI وب (زمانی که میکروفون در سطح مرورگر اجازه داده نشده، محدودیت UI حذف میشود). دورزدن کامل مجوز OS نیست.
- **فعالساز در کد:** `ez.H.enableAuthApiBypass=!0,ez.H.enableMicPermissionBypass=!0,ez.H.authApiOverrides=n` فقط وقتی `e=eq[r]` (کالکشن تنظیمشده) موجود باشد — یعنی مسیر کالکشن/بتا.
- **ریسک:** فلگها در localStorage استور ذخیره میشوند؛ دستکاری دستی از کنسول (بدون تغییر باینری) میتواند API-bypass را فعال کند و رفتار کلاینت را از حالت سرور منحرف سازد. شدت «بالا» برای دستکاری UX/امنیت کلاینت؛ تأثیر مستقیم سروری **UNVERIFIED**.

## ۲. window.__ch_* ( شدت: کم )

سطح HTML صفحات (`pg_home.html`, `pg_signin.html`, `pg_host-hub.html`, `prof.html`): کانتینرهای DOM با id/نامهای `__ch_deeplink_subview`، `__ch_interstitial_container`، `__ch_overlay`، `__ch_smart_toast`، `__ch_squircle(_path_container)`، `__ch_feed_container`.
داخل چانک: `__ch_recaptcha_v`، `__ch_record_debug_value`، `__ch_query_param_update`، `__ch_storage_update`، `__ch_update_header_title`، `__ch_pwa_styles`، `__ch_instant_hallway_snap_scroll`.
**نتیجه:** اینها hookهای داخلی وباپ (نه API عمومی) هستند — نقاط دستکاری اعلان/عمق لینک/توکن reCAPTCHA از کنسول. نفوذپذیری مستقل نیستند؛ کم.

## ۳. Endpointهای بدون احراز در کد فراخوانی ( شدت: متوسط — تأثیر سروری UNVERIFIED )

`__next_static_chunks_29cw9s6i7492c.js`:
- **مسیر مهمانِ گوشدادن (join path):**
  - `WEB_LISTENER_JOIN`: `POST {invite_code, name, recaptcha_token, session_id, ...staff_token?}` — احراز از طریق `recaptcha_token` + `session_id`، بدون کوکی کاربر. یعنی ورود مهمان صرفاً با توکن reCAPTCHA سمت کلاینت گیت میشود.
  - `WEB_LISTENER_ACTIVE_PING` و `WEB_LISTENER_LEAVE`: فقط `{session_id, staff_token?}` — هیچ توکن احراز کاربر.
  - `GET_HIGHLIGHT = /web_api/get_highlight/${e}/`، `GET_REPLAY_CHANNEL[_CHUNK] = /web_api/get_replay_channel/${e}[/${t}]` — شناسه در path، بدون پارامتر احراز در کد.
  - `LOG: "/__log"` — endpoint لاگ عمومی.
  - `JOIN_WEB_LISTENING_CHANNEL: /web_api/join_channel/${e}/` و `JOIN_CHANNEL` با `{channel}`.
- **دعوتنامهها:**
  - `JOIN_CONVO_BETA: "/redeem_invite_link"` با `{invite_code, phone_number, email, source}` (`sendAsFormData:!0`).
  - `SOCIAL_CLUB_INVITE: "/join_social_club_from_invite"` با `{phone_number, invite_code}`.
  - `GET_INVITE_CONVERSATION: "/web_api/get_invite_conversation"` — فقط با شناسه/کد دعوت.
- **احراز پیامکی وب:** `start_phone_number_web_auth` / `complete_phone_number_web_auth {phone_number, verification_code, web_rc_token, invite_code}` / `resend_phone_number_auth {phone_number, tokens:{web_rc_token}}` — گیت کد تأیید با `web_rc_token` (reCAPTCHA وب). نرخسنجی و امکان enumerate شماره/کد **UNVERIFIED** (تست نشد).

## ۴. کلیدهای لو رفته در باندل ( شدت: متوسط )

همه در `__next_static_chunks_29cw9s6i7492c.js` (سختکد شده، مستقل از env):
| کلید | مقدار |
|---|---|
| Agora App ID | `3489b00d5d104a45a00513316a32d3e4` |
| PubNub publish | `pub-c-c1276215-1562-4329-ad65-ba7889a6f6dc` |
| PubNub subscribe | `sub-c-0199cb66-9ec6-11ea-9123-e6a08f73ae22` |
| PubNub origin | `clubhouse.pubnubapi.com` |
| reCAPTCHA site key | `6Lf8IJcsAAAAAHr6Puq4KiD0A7jnz0ndgJUihuN2` |
| Giphy API key | `SRLj4jEX3SL4TDpxmVyGKBR96NjFv4Nx` |
| Marker.io key | `6362b73aade6d7dd1975e893` |

Agora App ID و PubNub subscribe key ماهیتاً عمومی/کلاینتاند اما پابلیش PubNub اگر با channelهای نامحدود استفاده شود میتواند انتشار پیام دهد (قابل بلاک در پنل PubNub — **UNVERIFIED** که restricted است). هیچ سرور secret (sk_live/AKIA و امثال آن) یافت نشد.

## ۵. مسیرهای پنهان ( شدت: کم )

`buildManifest.js` (routes ثبتشده):
- `/host-hub` — صفحه پنهان از ایندکس: `metaProps.no_index:true` (شواهد در `pg_host-hub.html`). با GET عادی 200 برمیگرداند (تأیید شد).
- `/auto-redirect-test` — صفحه تست در پروDUCTION باندل.
- `/j/join/[inviteCode]`، `/invite/[inviteCode]`، `/ch2/invite/[inviteCode]`، `/i/[slug]/[inviteCode]` — چهار مسیر موازی دعوتنامه.
- لندینگهای «fraternity»: **هیچ رشتهای با این نام در هیچ آرتیفکتی یافت نشد** — ادعای وجودشان **UNVERIFIED** (فقط مسیرهای بالا در buildManifest موجودند).

## ۶. کنترلهای هدر — GET واقعی سایت ( شدت: متوسط )

`curl -sI https://www.clubhouse.com/` (و `/host-hub` و یک chunk استاتیک):
- **موجود و درست:** `x-frame-options: DENY`، `x-content-type-options: nosniff`، `referrer-policy: strict-origin-when-cross-origin`، `cross-origin-opener-policy: same-origin`، کوکی `__cf_bm` با `HttpOnly; Secure; SameSite=None; Partitioned`، `csrftoken` با `SameSite=Lax; Secure`.
- **مفقود:**
  - `Content-Security-Policy` — **هیچ پاسخی CSP ندارد** (بحرانیترین فقره هدر؛ با وجوداین چون اسکریپتها self-hosted اند، کاهش ریسک دارد).
  - `Strict-Transport-Security` (HSTS)، `Permissions-Policy`، `Cross-Origin-Resource-Policy` — همه مفقود.
- نکته: `/` پاسخ `cache-control: public, max-age=14400` دارد که برای صفحه پویا/لاگینمحور نامتعارف است (صفحه از CF کش عمومی میشود؛ pg_home.html نشان میدهد `webAnalytics.windowId` per-request در HTML است — ریسک واقعی کم، اما قابل بهبود).

## ۷. جعلیپذیری دعوتنامه / دیپلینک ( شدت: متوسط )

- `redeem_invite_link` و `join_social_club_from_invite` هر دو صرفاً `invite_code` را در POST میبرند؛ کد دعوت یک رشته قابل حدس/دستکاری از URL مسیر (`/i/[slug]/[inviteCode]` و مشابه) است. اعتبارسنجی سمت سرور (یکبارمصرف بودن، امضا) **UNVERIFIED**.
- دیپلینک: URLهای نصب `https://clubhouse.app.link/app?%24deeplink_path=<route>&%24fallback_url=...` در `__NEXT_DATA__` همه صفحات ساخته میشوند؛ مقدار `%24deeplink_path` از روت صفحه میآید. جعلی `deeplink_path` میتواند کاربر را به مسیر دلخواه داخل اپ بفرستد — قابلیت اهرم (open-redirect در اپ) **UNVERIFIED** و به رفتار Branch SDK بستگی دارد.
- `staff_token` پارامتر اختیاری در join/ping/leave است — اینکه مقدارش چطور تولید/اعتبارسنجی میشود در باندل یافت نشد (**UNVERIFIED**).

---

## خلاصه شدت
- **بحرانی:** — (هیچ یافته تأییدشده بحرانی سمت کلاینت)
- **بالا:** فلگهای `enableAuthApiBypass`/`enableMicPermissionBypass` با استور ماندگار و مسیر فعالسازی در کد
- **متوسط:** CSP/HSTS/Permissions-Policy مفقود؛ کلیدهای Agora/PubNub/Giphy/reCAPTCHA هاردکد؛ endpointهای مهمان/دعوت بدون احراز در کد فراخوانی؛ جعلیپذیری invite_code/deeplink_path
- **کم:** window.__ch_*؛ `/auto-redirect-test` و `/host-hub` پنهان؛ cache-control عمومی صفحه اصلی

## موارد UNVERIFIED
1. اثر واقعی bypass فلگها روی سرور (فقط مسیر کلاینت تأیید شد)
2. محدودیت publish key PubNub
3. نرخسنجی/enumeration در auth پیامکی و endpointهای مهمان
4. یکبارمصرف/امضای invite_code
5. اهرم deeplink_path در اپ موبایل
6. لندینگهای «fraternity» (در آرتیفکتها یافت نشد)
# گزارش اسکن امنیتی APK کلابهاوس

**موضوع:** `clubhouse-26.12.08.xapk` — پکیج `com.clubhouse.app`
**نسخه:** versionName `26.12.08` / versionCode `1039613` — minSdk `32`، targetSdk `37` (compileSdk 37)
**تاریخ اسکن:** 2026-12-25 — **روش:** ایستا و غیرتهاجمی فقط-خواندنی (بدون هیچ درخواست GET/POST به سرورهای کلابهاوس)
**ابزار:** androguard 4.1.4 + apkInspector (موجود در محیط)، تجزیه AndroidManifest.xml و resources.arsc، اسکن بایت‌سطحی ۵ فایل DEX
**محل باز‌شده:** `/root/clubhouse-xapk/` (base = APK اصلی، xapk/ = ۲۲ اسپلیت)

**شواهد خام:** `/root/clubhouse-xapk/audit_scan_evidence.txt`، `/root/clubhouse-xapk/manifest_decoded.xml`، `/root/clubhouse-xapk/nsc_decoded.xml`

---

## ۱. محدودیت‌ها و صادق‌گویی درباره کد رمزشده

- کد تحت **obfuscation شدید DexGuard** است: نام کلاس‌ها به شناسه‌های بی‌معنی (مثل `Lwi;`، `CgBRfBglC`، `psUtGsditfPMwWD`) و بخش بزرگی از رشته‌ها به‌نظر string-encrypt شده می‌آیند. **ادعای «~۲۰ فایل DexGuard رمزِ قابل بازگشایی نیست» در پوشه فعلی تأیید نشد (UNVERIFIED):** در XAPK استخراج‌شده فقط ۵ فایل DEX معمولی در `base/` وجود دارد و هیچ فایل DEX/JAR جداگانه‌ی رمزشده‌ای پیدا نشد؛ اما به‌دلیل obfuscation، بازسازی منطق سطح روش‌ها ممکن نیست و تحلیل محدود به string-pool و مراجع API است.
- اپ اصلی Kotlin است اما `base/assets/index.android.bundle` یک **باندل React Native** هم هست (Hyperview) که جداگانه اسکن شد.

---

## ۲. یافته‌ها با شدت

| # | یافته | شدت |
|---|---|---|
| ۱ | نبود Certificate Pinning | **متوسط‌رو به بالا (Medium-High)** |
| ۲ | networkSecurityConfig ناقص — مسدودسازی cleartext تنظیم نشده | **متوسط (Medium)** |
| ۳ | دیپ‌لینک جعل‌پذیر: scheme سفارشی `clubhouse://` + Branch | **متوسط (Medium)** |
| ۴ | ۳۱ intent-filter با scheme `http://` در مانیفست | **کم (Low)** |
| ۵ | WebViewهای SDK شخص ثالث (JS enabled / JS bridge / file access) | **کم (Low)** |
| ۶ | کلیدهای سمت‌کاربر جاسازی‌شده در DEX | **اطلاعاتی (Info)** |

### یافته ۱ — نبود Certificate Pinning (Medium-High)
- کلاس OkHttp `CertificatePinner` در هر ۵ DEX حاضر است، اما **هیچ pin ثبت‌شده‌ای وجود ندارد**: صفر مورد رشته‌ی pin در قالب `sha256/<base64>` (تنها `sha256/` موجود یک توکن استایل Hyperview است، `classes2.dex` آفست 8402259). رشته‌های `getCertificatePinner`/`setCertificatePinner` صرفاً نام API هستند.
- پیاده‌سازی سفید‌لیست گواهی هم نیست: تنها استفاده از trust manager در کلاس `Lwi;` (classes2.dex) صرفاً wrapper استاندارد `X509TrustManagerExtensions.checkServerTrusted` است و هیچ مقایسه‌ای با گواهی انتظاری انجام نمی‌دهد.
- `networkSecurityConfig` هم شامل `<pin-set>` نیست (فایل کامل: `nsc_decoded.xml`).
- **اثر:** MITM با CA معتبر (نصب‌شده روی دستگاه) ترافیک API/realtime را رصد/دستکاری می‌کند.

### یافته ۲ — networkSecurityConfig ناقص (Medium)
`res/xml/network_security_config.xml` (ارزش resource `@7F17000A`) فقط شامل این است:
```xml
<network-security-config>
  <debug-overrides>
    <trust-anchors>
      <certificates src="system"/>
      <certificates src="user"/>
    </trust-anchors>
  </debug-overrides>
</network-security-config>
```
- `cleartextTrafficPermitted` **هیچ‌جا تنظیم نشده**؛ وقتی NSC حاضر باشد، پیش‌فرض `true` است (رفتار targetSdk≥28 فقط در غیاب NSC اعمال می‌شود). یعنی ترافیک HTTP رمز‌نشده در بیلد ریلیز مجاز است.
- `usesCleartextTraffic="true"` در مانیفست نیست (خوب)، اما با وجود NSC این ویژگی نادیده گرفته می‌شود و NSC حاکم است.
- `debug-overrides` به CA کاربر در حالت debug اعتماد می‌کند — بیلد ریلیز debuggable نیست، پس اثر عملی ندارد.
- از طرف دیگر، در ۵ DEX هیچ URL واقعی `http://` سرویس‌یافتنی نیست (فقط noise کتابخانه‌ای) — پس استفاده فعال از cleartext **احتمالاً نیست**، اما سیاست صریحاً آن را نمی‌بندد.

### یافته ۳ — دیپ‌لینک جعل‌پذیر (Medium)
- اکتیویتی اصلی `com.clubhouse.android.ui.ClubhouseActivity` با `exported="true"` و **۱۱۶ intent-filter** (شواهد: `manifest_decoded.xml`).
- **۱۵ فیلتر با scheme سفارشی `clubhouse://`** برای hostهای: `room`، `replay`، `house`، `explore`، `explore-houses`، `all_events`، `onboarding`، `settings`، `hyperview`، `yoti`، `twitter`، `instagram`، `native-redirect`، `auth-redirect`، `link-accounts`/`link-native-accounts`. هر اپی روی دستگاه می‌تواند `clubhouse://auth-redirect` یا `clubhouse://hyperview` را با پارامتر دلخواه بسازد — در نبود بازسازی کد (به‌دلیل DexGuard) توانستن تأیید پارامترها در سمت اپ UNVERIFIED است.
- **Branch:** فیلتر `android:autoVerify="true"` برای `https://clubhouse.app.link` (لینک/Branch دعوتنامه) + کلید `key_live_nk5cHBlBiqGQwtxgJzoFWmfmxqjZ8dPN` در `classes.dex`. autoVerify برای app.link تنها با تأیید Asset Links سمت دامنه معتبر می‌شود (بررسی سمت سرور خارج از محدوده). فیلترهای `clubhouse://` بدون autoVerifyاند و از هر اپی قابل فراخوانی‌اند.
- OAuth redirect receiver (`net.openid.appauth.RedirectUriReceiverActivity`, exported=true) callbackهای `clubhouse://twitter` و `clubhouse://instagram` را می‌پذیرد — در اندروید، هر اپی می‌تواند این scheme را intercept کند (سطح تهدید استاندارد custom-scheme OAuth).
-_receiverهای دیگر exported=true عمدتاً استاندارد SDKها هستند (FirebaseInstanceIdReceiver، DiagnosticsReceiver/ProfileInstallReceiver androidx) — ریسک پایین.

### یافته ۴ — scheme http در مانیفست (Low)
۳۱ intent-filter با `android:scheme="http"` (مثل `http://www.clubhouse.com/room/...`)، عمدتاً جفتِ فیلترهای https برای App Links. این‌ها فقط مالکیت URL را اعلام می‌کنند نه انتقال داده، ولی با یافته ۲ (سیاست cleartext باز) هم‌راستاست.

### یافته ۵ — WebView (Low)
فراخوانی‌های واقعی مکان‌یابی‌شده در بایت‌کد (کلاس فراخوان → API):
- `io.branch.referral.g` → `setJavaScriptEnabled` + `loadDataWithBaseURL` (همه در SDK Branch)
- `com.google.android.recaptcha.internal.zzcc` → `setJavaScriptEnabled` + `addJavascriptInterface`
- `com.stripe.android.connect.webview.StripeConnectWebView` → `setJavaScriptEnabled` + `addJavascriptInterface`
- `com.surveymonkey.surveymonkeyandroidsdk.SMFeedbackFragment` → `setAllowFileAccess` + `setJavaScriptEnabled` + `loadDataWithBaseURL`
- `rt`/`v0a` (obfuscated، Hyperview) → `loadDataWithBaseURL`
هیچ `setAllowUniversalAccessFromFileURLs` یافت نشد. `addJavascriptInterface`ها داخل SDKهای Google reCAPTCHA و Stripeاند (الگوی استاندارد خودشان)؛ اپ خودش bridge عمومی ثبت نکرده است — اما با obfuscation، وجود bridge در کد پنهان UNVERIFIED است.

### یافته ۶ — توکن‌ها و کلیدها (Info)
| توکن | محل | ارزیابی |
|---|---|---|
| `key_live_nk5cHBlBiqGQwtxgJzoFWmfmxqjZ8dPN` | classes.dex | Branch live key — عمومی سمت‌کاربر |
| `pk_live_51SnOrRQ6PE05PzmL...` + `pk_test_51Spe3wLy7ooN5XGB...` | classes3.dex | Stripe publishable key — عمومی |
| `pub-c-6878d382-5ae6-4494-9099-f930f938868b` | classes.dex | PubNub publish key — عمومی |
| `938de3e8055e42b281bb8c6f69c21f78` | classes.dex | Agora App ID (سازگار با شناسه شناخته‌شده کلابهاوس) — App ID محرمانه نیست؛ token RTC پیدا نشد (احتمالاً string-encrypt) |
| `6LcNAMYaAAAAAKDxm-jPPMrJvh_VTiWyWy4D9jp3` | classes.dex | reCAPTCHA site key — عمومی |
| Sentry DSN `https://18e5c1...6471@o325556.ingest.sentry.io/5714142` | manifest meta-data | در خود APK به‌صورت ردآکت‌شده/placeholder ذخیره شده (طول واقعی رشته همین است) — DSN کامل جاسازی نشده |
| Firebase/Google `AIza...`، `secret_`، `sk_live`، JWT (`eyJ...`) | — | **هیچ‌کدام یافت نشد** (احتمالاً DexGuard string-encryption یا فقط سرور-سمت) |

---

## ۳. کنترل‌هایی که سالم‌اند (نکات مثبت)

- `allowBackup="false"` ✔
- `debuggable` تنظیم نشده (false در ریلیز) ✔
- `extractNativeLibs="false"` ✔
- همه ContentProviderها exported=false (شامل FileProviderهای اپ) ✔
- `ChannelBroadcastReceiver` و `PushListenerService` exported=false ✔
- هیچ URL واقعی `http://` سرویس در DEXها (فقط noise) ✔
- signature stamp «com.android.stamp.source=https://play.google.com/store» — بیلد رسمی Play Store

## ۴. دسترسی‌های خطرناک‌نسبت (خارج از ۶ یافته، Info)

`READ_CALL_LOG` و `READ_PHONE_STATE` برای اپ چت صوتی غیرمنتظره‌اند و ارزش پیگیری دارند؛ `DETECT_SCREEN_RECORDING`/`DETECT_SCREEN_CAPTURE` حفاظتی‌اند. لیست کامل ۲۹ مجوز در گزارش بالا ثبت شد.

## ۵. پیشنهادهای اصلاحی

1. افزودن pin-set در NSC یا `CertificatePinner` با pinهای واقعی به ‌همراه پشتیبانی چرخش گواهی (یافته ۱، ۲).
2. `<base-config cleartextTrafficPermitted="false">` در NSC (یافته ۲).
3. اعتبارسنجی پارامترهای دیپ‌لینک `clubhouse://` (به‌خصوص `auth-redirect`، `native-redirect`، `hyperview`) در برابر ورودی از اپ‌های دیگر (یافته ۳).
4. حذف schemeهای `http://` از مانیفست (یافته ۴).
# گزارش اسکن امنیتی Clubdeck 2.6.5 (Electron)

**تاریخ:** 2026-12-25 · **نسخهٔ Electron:** 12.0.0 / Chromium 89.0.4389.69 (استخراج از `Clubdeck.exe`)
**منبع تحلیل:** نصاب `Clubdeck.Setup.2.6.5.exe` → `$PLUGINSDIR/app-64.7z` → `resources/app.asar`
**مسیرهای کاری:**
- باندل اصلی: `/root/rea3/clubdeck/app/resources/app.asar` (نصب‌شده در wine: `~/.wine64/.../Programs/Clubdeck`)
- کد استخراج‌شده: `/root/rea3/clubdeck/asar/` (main.prod.js ≈۱.۱۷MB + dist/renderer.prod.js)
- نسخهٔ دیکد‌شدهٔ جدول رشته‌ها: `/root/rea3/clubdeck/out/main.decoded.js` و `renderer.decoded.js` (۴۱,۸۳۵ رشته)
- کلیدها و روت‌ها: `/root/rea3/clubdeck/out/clubdeck_keys.txt` (۴ کلید) و `clubdeck_routes.txt` (۲۶۱ روت API)

باندل‌ها با javascript-obfuscator مخفی‌سازی شده‌اند؛ جدول رشته (`a0_0x397f` در main با آفست `0x187` و چرخش ۲۳۶مرحله‌ای تأییدشده با checksum `0x2a03e`، و `a0_0x4389` در renderer با آفست `0x122` و چرخش ۱۹۱مرحله‌ای checksum `0xd6c99`) به‌طور کامل دیکد شد و تمام شواهد زیر از کد دیکد‌شده استخراج شده است.

---

## ۱) پیکربندی webPreferences — شدت: بحرانی (Critical)

**شاهد (main.prod.js، سازندهٔ پنجرهٔ اصلی):**
```js
new BrowserWindow({
  'webPreferences': {
    'nodeIntegration': true,          // !0x0
    'enableRemoteModule': true,       // !0x0
    'webviewTag': true,               // !0x0
    'contextIsolation': false,        // !0x1
    'spellCheck': false,
    'zoomFactor': 0.75
  }
});
```
- `nodeIntegration: true` + `contextIsolation: false` → پردازهٔ رندرر دسترسی کامل به Node دارد (در renderer.decoded.js دقیقاً یک `require("electron")` دیده می‌شود؛ با nodeIntegration هر `require` در دسترس است).
- `enableRemoteModule: true` → رندرر می‌تواند از طریق remote به ماژول‌های main (fs, shell, …) دسترسی مستقیم داشته باشد.
- پارامتر `sandbox` تنظیم نشده — در Electron 12 پیش‌فرض بدون sandbox است (رشتهٔ 'sandbox' در باندل فقط در جدول رشته است، نه پیکربندی).
- **نتیجه:** هر تزریق اسکریپت (XSS) در رندرر = اجرای کد با دسترسی کامل Node در سطح کاربر (خواندن/نوشتن فایل، اجرای فرمان). محتوای ریموت (نام کاربران، پیام‌ها، embedها) در همین رندرر رندر می‌شود.

## ۲) بارگذاری محتوای ریموت در BrowserWindow — شدت: متوسط

**شاهد:** تنها `loadURL` پنجرهٔ اصلی محلی است:
```js
win["loadURL"]("file://"["concat"](__dirname,'/index.html'))
```
- هیچ `loadURL` ریموتی در main وجود ندارد (خوب). اما:
- `webviewTag: true` فعال است (سطح حملهٔ اضافی، حتی اگر tag در رندرر رندر مصرف مستقیم نداشته باشد).
- **بدون هندلر `will-navigate`** و **بدون `setWindowOpenHandler`** (صفر hit) — ناوبری پنجره محدود نشده.
- **`new-window` → openExternal بدون اعتبارسنجی scheme:**
```js
win['on']("new-window", function(e, url){ e['preventDefault'](); shell["openExternal"](url); });
```
هر URL هدف (شامل `file://` یا schemeهای دلخواه) بدون فیلتر به سیستم‌عامل سپرده می‌شود — شدت: متوسط/بالا بسته به سناریو.
- embed ریموت: iframe گیفی در رندرر (`allow="encrypted-media"`, `referrerPolicy="no-referrer-when-downgrade"`).

## ۳) IPCهای expose شده — شدت: بالا (در ترکیب با بند ۱)

- **۲۳۰+ کانال `ipcMain.handle`** با نام‌های عملیاتی کامل اکانت: `initClubhouse`, `requestMobileAuth`, `completeMobileAuth`, `logout`, `joinChannel`, `sendChannelMessage`, `sendChatMessage`, `block`/`unblock`, `followUser`, `createClub`/`deleteClub`, `addClubAdmin`, تمام عملیات Social Club، ریپلی (`saveReplay`, `downloadReplayAudio`, `getReplayChunk`), آپدیت (`checkForUpdate`) و … (فهرست کامل در شواهد جلسه؛ ~۲۳۰ کانال).
- چون contextIsolation خاموش است، هر اسکریپت تزریق‌شده در رندرر می‌تواند همهٔ این کانال‌ها را با هویت کاربر صدا بزند → کنترل کامل اکانت Clubhouse و اجرای عملیات مدیریتی هاوس.
- `allowRendererProcessReuse=false` و `app.setAppUserModelId("com.tenpercent.clubdeck")` نیز در main ثبت شده است.

## ۴) کلیدهای جاسازی‌شده در asar — شدت: بالا

| کلید | مقدار | محل |
|---|---|---|
| Agora App ID | `938de3e8055e42b281bb8c6f69c21f78` | main (کانفیگ پروفایل: `'agoraKey': "938de3e8055e42b281bb8c6f69c21f78"`) |
| Amplitude (سروری، `@amplitude/node`) | `37b8f15903f99f12e6167793e51386c7` | main: `require('@amplitude/node')["init"]("37b8f15903f99f12e6167793e51386c7")` |
| PubNub sub / pub | `sub-c-a4abea84-9ca3-11ea-8e71-f2b83ac9263d` / `pub-c-6878d382-5ae6-4494-9099-f930f938868b` (origin `https://clubhouse.pubnub.com`) | main کانفیگ پروفایل |
| Giphy API key | `omgKVj9HV95WdRo8pbPvznWw0UqLPbdf` | renderer: `new GiphyFetch("omgKVj9HV95WdRo8pbPvznWw0UqLPbdf")` |
- کلاینت‌های Agora/PubNub در `app.asar.unpacked/node_modules/agora-electron-sdk` باینری‌شان خارج asar است.
- با این کلیدها هر کسی می‌تواند telemetry جعلی Amplitude بفرستد، به PubNub کانکت شود (محدودیت‌ها به گرانت PAM سرور وابسته است) و Giphy را سوءاستفاده کند.

## ۵) ذخیرهٔ توکن روی دیسک — شدت: بحرانی

**شاهد (main.decoded.js):**
```js
profilePath = path.join(app.getPath("userData"), "profile.json");
...
profile["tokens"] = { 'access': ..., 'auth': ..., 'refresh': resp["refresh_token"] };
...
JSON.stringify(profile, null, 2) → fs.writeFileSync(profilePath, data, "utf8");   // بدون رمزنگاری
```
- در startup: `JSON.parse(readFileSync(profilePath))` → `token = tokens.auth`, `userId`, `deviceId`.
- **هر سه توکن (access/auth/refresh) plaintext در `%APPDATA%/Clubdeck/profile.json`** — بدون Keychain/DPAPI/Credman.
- رمزنگاری ncrypt-js فقط در یک نقطهٔ خاص استفاده شده و کلیدش هاردکد است:
```js
const NCrypt = require("ncrypt-js");
const c = new NCrypt("ncrypt-js");            // کلید secret = رشتهٔ لفظی "ncrypt-js"
const out = c.decrypt(data.version, "Something went wrong, please try again!");
```
- قبلاً در گزارش‌های قدیمی «electron-json-storage + ncrypt» ذکر شده بود؛ در نسخهٔ ۲.۶.۵ مسیر اصلی ذخیره، `writeFileSync` مستقیم روی `profile.json` است و `electron-json-storage` فقط require شده. حفاظت رمز عملاً صفر است.

## ۶) remote module — شدت: بالا

- `'enableRemoteModule': !0x0` در webPreferences (بند ۱). در Electron 12 این یعنی رندرر با `electron.remote` به آبجکت‌های main (از جمله `app`, `fs` از طریق ماژول‌ها) دسترسی دارد. ترکیب با XSS = RCE کامل.

## ۷) مکانیزم آپدیت — شدت: متوسط

**شاهد:**
- `resources/app-update.yml`:
```yaml
provider: generic
url: https://www.clubdeck.app/release/
updaterCacheDirName: clubdeck-updater
```
- electron-updater 4.6.1؛ در main علاوه بر autoUpdater، یک چک دستی axios انجام می‌شود:
```js
axios.get("https://www.clubdeck.app/release/version.json?v=" + Math.random())
```
- `checkSignature` جزو باندل است (مکانیزم داخلی updater)، اما در `app-update.yml` هیچ `publisherName` ثبت نشده → در ویندوز اعتبارسنجی امضای نصاب طبق پیکربندی انجام نمی‌شود؛ تنها اطمینان، HTTPS و امضای کد خود نصاب است.
- ارتقا: انتشار فایل آپدیت جعلی روی دامنه یا MITM شبکه (با نشستن روی کلاینت) + نبود pinning = نصب کد دلخواه. شدت: متوسط (وابسته به کنترل دامنه).

## ۸) افشای cookies/session — شدت: پایین

- احراز هویت با هدر توکن است، نه cookie: `headers["Authorization"] = "Token " + token` (+ `CH-DeviceId`, `CH-UserID`, `CH-AppVersion`, `CH-AppBuild`).
- `session.defaultSession` فقط برای بارگذاری extensionهای DevTools (React DevTools) استفاده شده؛ کوکی حساسی مدیریت نمی‌شود. ریسک اصلی افشا همان `profile.json` بند ۵ است.

## ۹) یافته‌های تکمیلی

- **Electron 12 / Chromium 89 (مارچ ۲۰۲۱)** — EOL؛ ده‌ها CVE شناخته‌شدهٔ Chromium بدون پچ. در ترکیب با nodeIntegration شدت کل را بالا می‌برد.
- **ضدMITM سمت کلاینت (ضدتحقیق):** با `get-ssl-certificate.get('clubhouseapi.com')` issuer گواهی چک و بین دو UA (`clubhouse/android` و CFNetwork iOS) سوییچ می‌شود؛ فقط کلاینت‌محور و دورزدنی.
- **Axios ^0.21.1** (قبل از فیکس CVE-2021-3749) — DoS با regex در followRedirects؛ شدت پایین.
- API base: `https://www.clubhouseapi.com/api` با ۲۶۱ روت (لیست: `clubdeck_routes.txt`)، timeout 60s روی کلاینت axios سروری.

## جدول خلاصهٔ شدت

| # | یافته | شدت |
|---|---|---|
| 1 | nodeIntegration=true + contextIsolation=false + sandbox خاموش | بحرانی |
| 5 | توکن‌های access/auth/refresh plaintext در profile.json | بحرانی |
| 3 | ۲۳۰+ کانال IPC از رندرر بدون ایزوله‌سازی | بالا |
| 6 | remote module فعال | بالا |
| 4 | کلیدهای Agora/Amplitude/PubNub/Giphy داخل asar | بالا |
| 2 | openExternal بدون فیلتر scheme + نبود will-navigate/setWindowOpenHandler | متوسط–بالا |
| 7 | آپدیت generic بدون publisherName (بدون pinning امضا در ویندوز) | متوسط |
| 9 | Electron 12 / Chromium 89 EOL | متوسط |
| 8 | افشای cookies/session | پایین |

**توصیه‌های کلیدی:** contextIsolation+preload و بستن remote؛ حذف nodeIntegration از رندرر؛ انتقال توکن‌ها به safeStorage/Keychain؛ فیلتر scheme در openExternal و setWindowOpenHandler؛ حذف کلیدهای ثابت از باندل؛ افزودن publisherName به app-update.yml و ارتقای Electron.


---

---
# پیوست ج — اسکن عمیق اپ اندروید


# گزارش کاوش عمیق کلابهاوس اندروید v26.12.08

## ⚠️ یافته کلیدی: فرض اصلی وظیفه نادرست بود

فایل `assets/index.android.bundle` (۱٫۶MB) **منطق اپ نیست** — با Metro ساخته شده (متن JS خام، ۱۷۷۵ ماژول) اما فقط شامل **فریمورک React Native** است: هسته RN (از نسخه 0.7x با پیام‌های deprecation امروزی)، Hyperview (کتابخانه XML-UI اینستاورک)، polyfillها و کتابخانه‌های پایه. در کل باندل:
- رشته‌ی `"/api/..."` = صفر مورد (تنها ۴ رشته `baseURL` متعلق به کلاینت‌های SDK)
- `room`: 0 | `karma`: 0 | `wave`: 0 | `invite`: 0 | `monetiz`: 0 | `soundboard`: 0
- تنها URLهای یافت‌شده، لینک‌های github/reactjs خود کتابخانه‌ها هستند (۲۶ مورد)

**منطق واقعی اپ** در جای دیگری است:
1. **۵ فایل DEX (~45MB) بومی Kotlin** با R8 rename شده اما رشته‌های دیتا (نام endpointها، مدل‌ها، فیلدها) دست‌نخورده باقی مانده‌اند — منبع اصلی این گزارش همین‌هاست.
2. **~۲۰ فایل کریپت‌شده در assets** با هدر `\x00IAP\x02` (DexGuard/IAPK) — لایه محافظت‌شده؛ بدون کلید رمزگشایی قابل بازکردن نیستند.
3. UIهای وب‌محور اپ با **Hyperview** (XML از سرور) رندر می‌شوند — endpointهای `get_hyperview` و `get_logged_out_hyperview` گواه آن است.

تمام داده‌های زیر از استخراج رشته‌های هر ۵ DEX (۴۵٫۷ میلیون بایت، ۱۳٬۳۱۲ رشته snake_case یکتا) به‌دست آمده. **هیچ فایلی تغییر داده نشد؛ فقط فایل‌های خروجی جدید ساخته شد.**

---

## ۱. زیرساخت شبکه

| مورد | مقدار |
|---|---|
| Base URL اصلی API | `https://www.clubhouseapi.com/api/` |
| CDN فایل صوتی/افکت | `https://static-assets.clubhouseapi.com/audiofile/` |
| سرویس ری‌اکشن‌ها | `https://reactions.clubhouseapi.com/reactions/...png` (نمونه هش‌دار در باینری) |
| Realtime | **PubNub** (کلاینت کامل v2/v3 داخلی: publish/signal/presence/files/message_actions/objects/datasync) |
| VOIP | Agora (`agora_native_mute`) |
| تأیید شماره | **Sinch** (`verificationapi-v1.sinch.com`) |
| مونتایز | **RevenueCat** (`api.revenuecat.com`, `api-paywalls.revenuecat.com`, `a.revenue.cat`) + **Stripe Financial Connections** (۱۵+ endpoint `link_account_sessions`) + Amazon IAP (`get_amazon_receipt`) |
| دیپ‌لینک/اتریبیوشن | Branch (`api2.branch.io`, `app.link/_strong_match`) |
| مانیتورینگ | Sentry, Instabug (`api.instabug.com/sdklogs/upload`), SurveyMonkey |
| Giphy | `api.giphy.com`, `x.giphy.com` |
| دامنه‌های عمومی | `clubhouse.com`, `www.clubhouse.com/clips/`, `www.clubhouse.com/karma`, `clubhouse.com/house/` |
| URL جالب داخلی | `https://api-production.8-lives-cat.io/` و `https://assets.pawwalls.com` — دو endpoint که در هیچ اسکنی دیده نمی‌شوند؛ به‌نظر می‌رسد به شبکه‌ی paywall/آزمایشی مرتبط‌اند |
| Deeplink داخلی | `clubhouse://clip_reactions?channel=...` |

## ۲. Endpointهای API کلابهاوس (نام متدها — دقیقاً همان رشته‌های موجود در `ServerDataSource`)

**۳۶۵ نام متد یکتا** استخراج شد (فایل کامل: `endpoints_final.txt`). نکته: برخی رشته‌ها بین endpoint و فیلد UI مشترک‌اند؛ موارد کاملاً endpoint-گونه:

### اتاق‌ها و استیج
`get_channel` · `join_channel` · `leave_channel` · `create_channel` · `invite_speaker` · `uninvite_speaker` · `accept_speaker_invite` · `reject_speaker_invite` · `add_speaker` · `remove_speaker` · `mute_speaker` · `mute_other_speakers` · `mute_others` · `channel_speaker_mute/unmute` · `update_speaker_call_status` · `report_speaker_mute_state` · `block_from_channel` · `remove_from_channel` · `audience_reply` · `get_channel_audience` · `hide_from_audience` · `can_hide_self_from_audience` · `get_channel_user_poll` · `create_channel_user_poll` · `remove_channel_user_poll` · `update_channel_user_status` · `get_channel_replayers` · `get_channel_shares` · `get_channel_messages` · `get_channel_message_likes` · `send_channel_message` · `send_channel_reaction` · `delete_channel_message` · `get_channel_banner` · `set_channel_banner` · `remove_channel_banner` · `set_channel_title` · `update_channel_automod_setting` · `get_end_of_room_card` · `get_room_recap` · `get_welcome_room_conversation` · `get_reportable_channels` · `report_departed_speakers` · `get_channel_replayers` · `get_suggested_speakers` · `get_host_banner_history`

### Hand raise (دست بلند کردن)
`get_handraise_queue` · `update_handraise_queue_setting` · `dismiss_handraise_request` · `change_handraise_settings` · فیلدها: `handraise_queue_default/options/setting`, `handraise_count`, `handraise_indicator`, `handraise_dismissed`, `can_edit_handraise_queue`, `is_handraise_enabled/available`, `HAND_RAISE_DISABLED`, رویداد realtime: `hand-raised`, `hand-raised-requested`, `hand_raising`؛ آموزش: `KEY_SEEN_RAISE_HAND_EDUCATION`, `AUTO_MOD_HAND_RAISE_TOAST_*`

### Wave (سلام موجی)
`send_wave` · `accept_wave` · `cancel_wave` · `get_initiated_waves` · `get_received_waves` · مدل‌ها: `WaveRequest`, `SentWave`, `WaveCoordinator`, `DefaultWaveRepo`, `WaveDataSource` (ماژول مستقل `com.clubhouse.wave.data.repos`) — wave در نسخه ۲۶ یک ماژول داده‌ی مجزاست.

### Replay
`join_replay_channel` · `leave_replay_channel` · `get_replays` · `get_replay_chunk` · `save_replay` · `delete_replay` · `hide_replay` · `hide_replay_from_profile` · `hide_self_from_replay_audience` · `update_replay_visibility` · `download_replay_audio` · `get_saved_replays` · `get_profile_replay_feed` · `is_replay_enabled` · `can_disable_replay` · `session_replay_metadata`

### Clips (ویدیوهای کوتاه)
`create_clip` · `get_my_clips_feed` · `get_highlights_feed` · `get_highlights` · `get_highlight` · `delete_highlight` · `get_highlight_share_targets` · `send_highlight_reaction` · `delete_share` · `disable_channel_clips` · `clips_permission` · `num_clips` · `is_third_clip` · `clip_audio_stream` — پلی‌بک clips با **قالب‌های Rive** (دانلود/cache/prefetch قالب‌های `clip Rive template`) و شمارش‌گرهای تلمتری داخلی: `clips_feed.clip_load_time.after_feed_fetch`, `clips_feed.highlights_feed_response_time`. Deeplink اشتراک: `https://www.clubhouse.com/clips/%d`

### سوشال کلاب‌ها (Social Clubs — جایگزین جدید Houseها)
`create_social_club` · `delete_social_club` · `get_social_club` · `get_social_club_members` · `search_social_club_members` · `join_social_club` · `leave_social_club` · `join_social_club_waitlist` · `leave_social_club_waitlist` · `update_social_club_waitlist` · `get_social_club_waitlist` · `add_waitlist_question` · `invite_contact_to_social_club` · `invite_social_club` · `add_social_club_member` · `remove_social_club_member` · `create_social_club_event` · `delete_social_club_event` · `update_selected_event` · `get_social_club_event_rsvp_list` · `get_social_club_events` · `get_social_club_guide` · `set_social_club_guide` · `get_social_club_highlights_feed` · `get_social_club_link` · `get_social_club_prompt` · `get_social_club_recommendations` · `get_user_social_clubs` · `update_social_club_{description,name,photo,settings}` · `can_create_social_club` — کل ماژول `com.clubhouse.socialclub.*`

### چت/DM و کانورس‌ها (ماژول جدید «Conversations»)
`create_conversation` · `get_conversation(s)` · `get_archived_conversations` · `add_conversation_members` · `remove_conversation_member` · `add_conversation_reaction` · `remove_conversation_reaction` · `get_conversation_reactions` · `add/delete_conversation_segment` · `get_conversation_segments` · `get_conversation_summary` · `accept/block/hide_dm_conversation_request` · `get_dm_conversation_requests` · `search_dm_conversations` · `send_chat_message` · `get_chat_messages` · `update_last_read_message` · `update_member_can_reply` · `set_chat_permission` · `subscribe/unsubscribe_to_conversation` · `post_to_house_chat` — کامپوننت UI: `ConversationTranscriptList` (زیرنویس متنی گفتگو)

### Transcription / صوت سفارشی / Cue Cards
`create_custom_voice` · `create_custom_voice_segment` · `check_create_custom_voice_progress` · `check_create_custom_voice_segment_progress` · `delete_custom_voice` · `get_custom_voice_opt_in` · `open_custom_voice_opt_in` · `has_custom_voice` · `create_custom_voice_response(timeoutSeconds=...)` — یعنی کلابهاوس **کلون صوتی کاربر** را دارد (Custom Voice). به‌علاوه: `get_cue_card_recommendations`, `report_cue_card_status`, `cue_card_config`.

### Karma
`get_karma_details` → `KarmaDetails` شامل `karmaScore`, `karmaBand`, `karmaTiers`, `KarmaTierThreshold`, `KarmaTip`, `showsKarmaMedal`, `hasKarmaCircle`, `karmaBandContent` — صفحه‌ها: `KarmaDashboardFragment`, `KarmaPointsInfoFragment`, `KarmaIndicator` داخل کانال. لینک learn-more: `https://www.clubhouse.com/karma`. تلمتری: `KARMA_DASHBOARD_KARMA_INFO_TAPPED`, `KARMA_DASHBOARD_LEARN_MORE_TAPPED`.

### مونتایز و کوین‌ها
- مدل: `virtual_currencies`, `get_virtual_currencies`, `NO_VIRTUAL_CURRENCY_BALANCES_FOUND`, `InsufficientCoinBalanceException`
- واکنش‌های پولی: `get_paid_reactions_in_channel`, `send_paid_reaction_thanks`, `can_send_paid_reacts`, `can_send_paid_react_thanks`, `is_eligible_for_paid_reactions`, `paid_reactions`, `paid_profile_reactions`, `audio_reactions`, `emoji_reactions`, `gif_reaction`, `channel_reactions`, `get_available_reactions`, `create_react_context`
- تلمتری purchase: `paid_react.coins_purchase.attempted/succeeded/abandoned`, `paid_react.coins_purchase.duration`, `paywall.storefront_country.*`
- Paywall: RevenueCat UI کامل (Template 1..7، `PaywallProtectedContent(feature=...)`)، `update_paid_feature_eligibility`, `OnboardingPaywallFragment`, `SettingsPaywallUpsellView`
- درآمد سازنده: `TransactionPayoutEvent`, `NextPayout`, `payoutDate`, `is_payout_eligible`, `payoutEligibilityList`, Contributor Rewards: `accept_contributor_awards_terms`, `ContributorRewardsSection(s)/Overview`
- استرایپ: `start_stripe_connect_session`, `set_as_default_payment_method`, Link Account Sessions
- ایننتیو: `LinkConsumerIncentive`, `UpdateAvailableIncentives`, `IncentiveParams`, `incentiveEligibilitySession`, `instantDebitsIncentive`, `incentive_display_text`

### سایر endpointهای مهم (پنهان/کم‌رIterationش)
`get_profiles_who_viewed_you` · `get_discovery_feed` · `get_feed_v3` · `get_profile_poll_feed` · `get_user_badges` · `get_user_photo_history` · `get_comms_campaign` · `get_user_announcement` (با CDN `d3qzfh5bsuvlnt.cloudfront.net/user_announcements/...`) · `create_incident` · `get_incident_categories` · `get_moderator_action_history` · `post_create_support_ticket` · `post_paywall_events` · `post_receipt` · `post_redeem_web_purchase` · `get_offerings` · `get_product_entitlement_mapping` · `get_customer` / `get_customer_center_config` · `set_anonymous_status` · `get_hyperview` / `get_logged_out_hyperview` · `get_url_preview` · `get_language_preferences` · `update_language_preferences` · `start_age_verification` · `add_age` · `update_nsfw_status` · `hide_nsfw` · `has_enabled_nsfw` · `android_user_termination` · `join_house` / `create_a_house` / `remove_from_house` / `post_town` / `channel-rating` (نظام House/Town قدیمی‌تر) · `create_password` · `start_phone_number_auth` · `start_change_phone_number` · `start_lost_password_access` · `auth_get_restore_credential` / `auth_create_restore_credential` (Android Credential Manager) · `get_amazon_receipt` · `fetch_token` · `fetch_policy` · `post_diagnostics` · `post_attributes` · `post_auth_completion_metrics` · `join_eligibility` · `is_automatic_invites_enabled` · `get_unified_invite_link` · `get_invite_link_info` · `get_content_invite_info` · `get_group_suggested_invites` · `get_suggested_follows_similar/all` · `get_cofollows`/`get_mutual_cofollows` · `update_user_capabilities` · `get_friend_...` (ماژول Friends: `Friends(audienceText=...)`) — **friend zone/guest zone با این نام وجود ندارند**؛ معادل امروزی: «Friends» به‌عنوان سطح audience اتاق (Public/Friends/FriendsOfFriends/Private) و ویژگی Guests صرفاً به‌صورت `add_guests_selected`.

## ۳. سامانه Experimentation / Feature Flags

- ماژول اختصاصی: `com.clubhouse.experimentation.ExperimentBehavior`، دیتابیس محلی `experiments_table` (CREATE/DROP در باینری)، «V3 Session experiments configurations».
- مکانیزم override دیباگ: `ExperimentationOverrideFragment` + `FEATURE_FLAG_OVERRIDE_PREF`, `EXPERIMENTATION_OVERRIDE_PREF` (کاربر می‌تواند از UI دیباگ، مقدار فلگ را محلی override کند — رشته‌های `disabled_by_flag`, `add_feature`).
- فلگ‌های client-side یافت‌شده (نام دقیق): `is_automod_enabled` · `is_channel_user_poll_enabled` · `is_chat_enabled` · `is_live_replies_enabled` · `is_public_channels_enabled` · `is_handraise_enabled` · `is_speaker_actions_enabled` · `is_large_house_mode_enabled` · `is_web_listening_enabled` · `are_highlights_enabled` · `private_conversations_enabled` · `message_requests_enabled` · `follower_requests_enabled` · `gifs_enabled` · `contact_upload_enabled` · `proactive_reporting_enabled` · `is_automatic_invites_enabled` · `app_verification_enabled` · `anonymous/incognito`: `anon_screen_recording_blocker`, `set_anonymous_status` · `clips_fast_start` · `mobile_handoff_enabled` · `external_surround_sound_enabled`
- اکثر فلگ‌های محصول به‌صورت ریموت در پاسخ‌های API (`features_flags` / `session_features_flags` در دیتابیس سشن) می‌آیند؛ نام‌هایشان روی کلاینت ثابت نیست.
- رویدادهای تحلیلی مرتبط: `FEATURE_FLAGS`, `EXPERIMENTS`, `EXPERIMENTS_ENABLED`, `EXPERIMENTS_LIMIT_PER_REQUEST`.

## ۴. ژست‌ها و اکشن‌های اتاق (room gestures)

| اکشن | نمادهای باینری |
|---|---|
| بلند کردن دست | `RAISE_HAND`, `raise_hands`, `unraise_hands`, `hand-raised`, `handraise_queue*`, `HAND_RAISED`, `HAND_RAISE_AVAILABLE/DISABLED` |
| ری‌اکشن | `send_channel_reaction`, `emoji_reaction_options`, `audio_reactions`, `gif_reaction`, `paid_reactions`, `get_available_reactions`, `send_paid_reaction_thanks`, دیپ‌لینک `clubhouse://clip_reactions` |
| Wave | `send_wave`/`accept_wave`/`cancel_wave` با مدل coordinator مستقل |
| میوت | `mute_audio`, `mute_speaker`, `mute_other_speakers`, `mute_others`, `channel_speaker_mute/unmute`, `agora_native_mute`, `should_join_muted`, `is_preview_muted`, `update_microphone_enabled` |
| کنترل اسپیکر | `invite_to_stage`, `add_speaker`, `remove_speaker`, `accept/reject_speaker_invite`, `update_speaker_call_status`, `can_mute_speakers`, `can_rejoin_stage_directly`, `can_update_automod_setting`, `report_speaker_mute_state` |
| AutoMod | `update_channel_automod_setting`, `get_moderator_action_history`, `AUTO_MOD_HAND_RAISE_TOAST_*`, `hide_moderator_indicator` |
| Video/RTMP | پیش‌انتقال‌های RTMP در SDK (`RTMP_STREAM_PUBLISH_REASON_CONNECTION_TIMEOUT`) |

**Soundboard به این نام وجود ندارد**؛ معادل امروزی: `create_custom_voice*` (صدای سفارشی/کلون)، فایل `ambient.mp3` از CDN، و `get_replay_chunk`/`download_replay_audio` برای صوت replayها.

## ۵. ثابت‌های عددی و session

رشته‌های عددی و پیکربندی timeout یافت‌شده (کامل: `numeric_strings.txt`، ۲۷۴ رشته timeout):
- PubNub: heartbeat/presence با guard «Presence timeout is too low. Defaulting to: 20» (حداقل ۲۰ ثانیه)، `getNonSubscribeRequestTimeout`، `CONNECTION_CHANGED_KEEP_ALIVE_TIMEOUT`
- `CreateCustomVoiceResponse(timeoutSeconds=...)` و `NavigateToRecordPolling(timeoutSeconds=...)` — polling تولید صدای سفارشی و ضبط
- Sentry: `io.sentry.traces.deadline-timeout`, `io.sentry.anr.timeout-interval-millis`, `is_anr_v2_available`
- `messageTimeoutHours`, `onlineTimeoutMinutes` (پیکربندی ریموت چت/presence)
- `BILLING_OVERRIDE_SERVICE_CALL_TIMEOUT`, `AUDIO_TRACK_THREAD_JOIN_TIMEOUT_MS`, `AUDIO_RECORD_THREAD_JOIN_TIMEOUT_MS`
- مقادیر عددی ۴+ رقمی متعدد (۵٬۰۰۰ تا ۱٬۰۰۰٬۰۰۰+) در جدول جدا موجود است؛ نگاشت به معنا نیازمند decompile متد است، چون رشته‌های عددی خالص بدون زمینه قابل انتساب مطمئن نیستند.

## ۶. endpointهای URL که در اسکن‌های قبلی نبودند

1. `https://api-production.8-lives-cat.io/` — دامنه سفارشی ناشناس
2. `https://assets.pawwalls.com` (+`/icon.jpg`) — هاست assetهای paywall (pawwalls ≠ RevenueCat paywalls رسمی؛ دامنهٔ کم‌شناخته)
3. `https://static-assets.clubhouseapi.com/audiofile/`
4. `https://reactions.clubhouseapi.com/reactions/{hash}_{ts}.png`
5. `https://d3qzfh5bsuvlnt.cloudfront.net/user_announcements/comms/sample_hero.png`
6. `https://monitoring.instabug.com/api/sdk/v3` و `https://api.instabug.com/sdklogs/upload`
7. `https://verificationapi-v1.sinch.com/`
8. `https://www.gstatic.com/recaptcha/verify_key/orcas/prod/android/verify_key.txt` (reCAPTCHA device attestation)
9. `https://www.clubhouse.com/karma`, `https://clubhouse.com/house/`, `https://clubhouseapp.zendesk.com/...`, `https://www.notion.so/joinclubhouse/79f7abf76ba14c639b7c784fc92194d8`
10. کل دامنه Stripe Financial Connections (۱۵+ مسیر `connections/auth_sessions/...` و `link_account_sessions/...`) برای اتصال حساب بانکی سازنده‌ها.

## ۷. معماری نسخه ۲۶ (جمع‌بندی)

- اپ از RN-centrism فاصله گرفته: منطق کامل در **Kotlin/Compose** با Hilt، ماژول‌های `com.clubhouse.android.{data,ui}`, `com.clubhouse.{rooms,profile,wave,socialclub,conversations,paywall,experimentation,clips}`.
- `index.android.bundle` فقط میزبان Hyperview (UIهای وب-XML سمت سرور) و هسته RN است — احتمالاً برای صفحات logged-out/onboarding HTML-گونه.
- لایه‌ی DexGuard با ~۲۰ دامپ رمز (`\x00IAP\x02`) از بخش‌های حساس (کلیدها، antitamper) محافظت می‌کند؛ بدون رمزگشایی داینامیک قابل خواندن نیست.

## فایل‌های تولیدشده در /root/clubhouse-xapk/
`endpoints_final.txt` (۳۶۵ متد)، `endpoint_candidates.txt` (۵٬۹۷۵ رشته)، `all_snake_strings.txt` (۱۳٬۳۱۲)، `experiment_candidates.txt`، `realtime_events.txt`، `karma_terms.txt`، `monetize_terms.txt`، `clip_hits.txt`، `wave_terms.txt`، `transcript_terms.txt`، `guest_terms.txt`، `friend_terms.txt`، `paid_terms.txt`، `numeric_strings.txt`، `urls.txt` (از DEX)، `rn_urls.txt` (از باندل).


---

---
# پیوست د — اسکن عمیق وباپ


# کاوش عمیق باندل جاوااسکریپت وباپ رسمی clubhouse.com
تاریخ: ۱۴۰۵/۱۰/۰۴ — فقط-خواندنی (فقط GET عمومی، بدون action/لاگین، ~۱۶ درخواست با فاصله)

منابع واقعی: HTML صفحات `www.clubhouse.com/@user`، `/signin`، `/home`، `/host-hub` + دانلود کامل ۸ chunk مینیفای Next.js (Turbopack) با buildId **`Y2QCsxqwmXMN-I_byRDW_`** + `_buildManifest.js`. فایلهای خام در `/tmp/chweb/` (بزرگترین chunk منطق اپ: `29cw9s6i7492c.js` ~452KB).

نکتهٔ معماری: صفحهٔ اصلی dotcom (`/`) و `/jobs` Next.js نیستند (static dotcom bundle). وباپ واقعی Next.js روی مسیرهای اپلیکیشنی سرو میشود. `/app` و `/karma` ریدایرکت خارجی (app.link / support) هستند.

---

## ۱) جدول کامل مسیرهای Next.js (Route Table — از `_buildManifest.js`)

| مسیر | نوع | یادداشت |
|---|---|---|
| `/users/[username]` | عمومی | صفحهٔ پروفایل (باندل اصلی از همین لود شد) |
| `/room/[channelHash]` | دینامیک | اتاق زنده |
| `/clips/[clipId]` | دینامیک | پخش کلیپ/ریپلی |
| `/convo/[conversationId]` | دینامیک | مکالمهٔ صوتی async (Convo Plus) |
| `/home` | SSP | فید؛ بدون توکن → شل خالی |
| `/signin` | SSP | ورود با پیامک + reCAPTCHA v3 |
| `/house/[houseSlug]` | دینامیک | هاوس (social club) |
| `/download` | ثابت | صفحۀ دانلود اپ |
| `/host-hub` | **بدون لینک** | داشبورد میزبان — با GET عمومی شُل برگشت (SSP گیتدار) |
| `/auto-redirect-test` | **بدون لینک** | مسیر تستی باقیمانده در پروداکشن |
| `/invite/[inviteCode]`، `/j/join/[inviteCode]`، `/c/join/[join-code]`، `/ch2/invite/[inviteCode]`، `/i/[slug]/[inviteCode]` | دینامیک | خانوادهٔ دعوت‌نامه‌ها (نسخه‌های متعدد/تاریخی) |
| `/redeem_invite_link` | non-page endpoint | POST از باندل — «JOIN_CONVO_BETA» |
| `/ucsb/aepi`، `/uf/chiphi`، `/usc/dg`، `/usc/kappa`، `/usc/sigchi`، `/usc/theta`، `/usc/tke` | **بدون لینک، هاردکد** | لندینگهای انجمنی دانشگاهی (fraternity) — فقط در manifest |
| `/_app`، `/_error` | فریمورک | — |

---

## ۲) جدول Endpointهای وباپ (خروجی regex باندل — module 37872 + wrapper module 29cw9s6i7492c)

دو کلاینت axios موازی: **authed** (baseUrl prod = `https://clubhouseapi.com`، احراز با کوکی + `XSRF-TOKEN`) و **public** (baseUrl نسبی، هم‌مبدا با وب). هدر سراسری هر دو: `CH-Web-AppVersion` و `CH-Web-Version`. بدون GraphQL و بدون web-socket مستقیم — realtime فقط PubNub/Agora سمت کلاینت.

| Endpoint | متد | فیلدهای بدنه/کوئری | وضعیت نسبت به اسکن قبلی |
|---|---|---|---|
| `/web_api/me` | POST | `{}` | موجود |
| `/web_api/get_feed_v3` | POST | `next_cursor` | موجود |
| `/web_api/get_profile` | POST | `username` **یا** `user_id` | موجود |
| `/web_api/search` | POST | `query`, `limit_to_object_types[]` | موجود |
| `/web_api/join_channel` / `leave_channel` | POST | `channel` | موجود |
| `/web_api/become_speaker` | POST | `channel` | موجود |
| `/web_api/active_ping` | POST | `channel` | موجود |
| `/web_api/send_channel_message` / `get_channel_messages` | POST / **GET** | `channel,message` / `channel` | موجود |
| `/web_api/emoji_reaction` | POST | `channel,emoji` | موجود |
| `/web_api/gif_reaction` | POST | `channel,giphy_id` | **جدید برای وب** |
| `/web_api/set_channel_title` | POST | `channel,title` | موجود |
| `/web_api/create_channel` | POST | `social_club_id,is_chat_enabled,is_public_room,is_replay_enabled,is_private,is_social_mode,handraise_permission,user_ids[],topic_ids[],source,topic,link,privacy_level` | موجود (schema کامل شد) |
| `/web_api/get_create_channel_targets` | POST | — | **جدید** |
| `/web_api/follow` | POST | `user_id,source` | موجود |
| `/web_api/audience_reply` | POST | `channel,raise_hands,unraise_hands(!raise)` | **جدید — مکانیزم mic-queue در وب** |
| `/web_api/get_friend_zone_match` | POST | `user_id` (اختیاری) | **جدید — friend zone** |
| `/web_api/get_edge_stories` | **GET** | `next_cursor` | **جدید** |
| `/web_api/get_highlight/<id>/` | **GET** | path param | **جدید** |
| `/web_api/get_replay_channel/<id>` و `/get_replay_channel_chunk/<id>/<chunk>` | **GET** | path param | **جدید — پخش ریپلی در وب** |
| `/web_api/get_conversations` | POST | `is_private_only,next_cursor` | موجود |
| `/web_api/get_conversation` | POST | `conversation_id` | موجود |
| `/web_api/get_conversation_unread_summary` | POST | (cache key: `fetch_unread_conversation_summary_<id>`) | **جدید** |
| `/web_api/create_conversation` | POST | `privacy_level,user_ids[],is_private,social_club_id,source` | موجود |
| `/web_api/update_conversation_title` | POST | `conversation_id,title` | **جدید** |
| `/web_api/delete_conversation` | POST | `conversation_id` | **جدید** |
| `/web_api/add_conversation_segment` | POST (multipart) | `conversation_id,audio_file,audio_format_type(MP4=1/WEBM=2),client_segment_id,segment_batch_id,duration,attached_url` | **جدید** |
| `/web_api/delete_conversation_segment` | POST | (segment) | **جدید** |
| `/web_api/mark_conversation_segment_listened` | POST | `conversation_id,segment_id` | **جدید** |
| `/web_api/send_conversation_emoji_reaction` | POST | `conversation_id,segment_id,emoji` | **جدید** |
| `/web_api/ask_question_about_conversation` | POST | `conversation_id,prompt` | **جدید — AI روی مکالمه** |
| `/web_api/ask_question_about_me` | POST | (prompt) | **جدید — AI روی پروفایل خود** |
| `/web_api/get_invite_conversation` | POST | `invite_code` | **جدید** |
| `/web_api/get_social_club` | POST | `social_club_slug` **یا** `social_club_id` + `is_for_social_club_open:true` | موجود |
| `/web_api/get_user_social_clubs` | POST | — | موجود |
| `/web_api/get_social_club_members` | POST | — | موجود |
| `/web_api/get_social_club_messages` | POST | `social_club_id,social_club_slug` (multiFetch با کلید `messages`) | موجود |
| `/web_api/send_social_club_message` | POST | `social_club_id,message` | در اپ وب ارسال فعال است (برخلاف یافتهٔ قبلی UI خودمان) |
| `/web_api/get_social_club_message_thread` | POST | `social_club_id,message_id_str` | موجود |
| `/web_api/send_social_club_threaded_message` | POST | `social_club_id,message_id_str,message` | **جدید** |
| `/web_api/send_social_club_message_emoji_reaction` | POST | `social_club_id,message_id,add_reaction,emoji_id` | موجود |
| `/web_api/update_last_read_social_club_message` | POST | `social_club_id,message_id` | **جدید** |
| `/web_api/start_phone_number_web_auth` / `complete_…` / `resend_…` | POST | `phone_number,web_rc_token,invite_code` / `+verification_code` / `phone_number,tokens.web_rc_token` | **جدید — خانوادهٔ auth وب** |
| `/web_api/guest_join_channel/<channel>/<guestId>/<expTime>` | POST (public client) | path param؛ بدون لاگین | **جدید — گست فلوی وب** |
| `/web_api/guest_active_ping/<guestUserId>/<channelId>/<guestId>/<expTime>` | POST | path param | **جدید** |
| `/web_api/guest_leave_channel/<channelId>/<guestUserId>/<guestId>/<expTime>` | POST | path param | **جدید** |
| `/web_api/record_guest_action_trails` | POST | `action_trails,guest_user_id` | **جدید** |
| `/web_api/web_listener_join/` | POST (public client) | `invite_code,name,recaptcha_token,session_id,[staff_token]` | موجود (schema کامل؛ به error `channel_web_listening_disabled` حساس) |
| `/web_api/web_listener_active_ping/` / `_leave/` | POST | `session_id,[staff_token]` | موجود |
| `/web_api/record_action_trails` | POST | `action_trails[]` | موجود |
| `/rsvp_social_club_event_from_invite` | POST (public) | `invite_code,rsvp_status` (enum: PENDING/ATTENDING/INTERESTED/DECLINED) | **جدید** |
| `/join_social_club_from_invite` | POST (public) | `phone_number,invite_code` (multipart) | **جدید** |
| `/redeem_invite_link` | POST (public) | `invite_code,phone_number,email,platform,source` (multipart) | **جدید — Convo Beta** |
| `/api/logout` | POST (authed) | — | **جدید** |
| `/__log` | POST (public) | form: `event,window_id,content_data[,event_data JSON]` | **جدید — تله‌متری وب** |

جمع: **~۵۰ endpoint در وباپ**؛ حدود ۲۰ مورد نسبت به اسکن قبلی `/root/clubhouse-ENDPOINTS-FULL.md` جدید/تازه‌مستند هستند.

---

## ۳) فیلدهای schema مدلها (snake_caseهای لو رفته از کد)

- **اتاق/کانال:** `is_chat_enabled, is_replay_enabled, is_private, is_public_room, is_social_mode, is_explore_channel, is_nsfw, is_muted, is_speaker, is_moderator, is_handraise_enabled, is_handraise_available, is_replay_available, is_pinned_links_available, is_automatic_speaker_approval_available, is_guest_user, is_staff, is_topics_available, is_saved, is_rejoin, privacy_level (public/private/social_club)`
- **هاوس:** `is_club_admin, is_club_member, is_club_follower, is_club_pending_accept, is_pending_accept_club_rules, is_pending_member, is_member_only, is_founder, is_leader, is_event_creator, is_event_cohost, is_for_social_club_open`
- **کاربر/مکالمه:** `is_private_only, is_unread, is_requested, is_route_part_of_skip_web_xp`، meta پروفایل: `isGuestUser, hasProtectedProfile`، permissions: `canDm, canWave`، وضعیت فالو: `following/not_following/requested`
- **enumهای کلیدی:** `handraise_permission`: `0=Disabled,1=All,2=FollowedBySpeakers,3=Members`؛ `platform`: `-1 Unknown,1 iOS,2 Android,4 Web`؛ `source`: `4 Profile,5 Channel,9 Search,13 Explore,14 Hallway,17 Activity,24 Backchannel,27 InAppToast,34 Replay,48 NavBar,49 SocialClub,60 EdgeStory,80 Conversation,90 PrivateConversation,91/92 AsyncBetaInvite,98 LiveRoomPreview`؛ `audio_format_type`: `MP4=1, WEBM=2`؛ privacy levels: `dm/friend/friend_of_friend/house` و `DM/FRIENDS_ONLY/FRIENDS_OF_FRIENDS/SOCIAL_CLUB_MEMBERS`.
- **error_codeهای لو رفته:** `conversation_subscription_limit, channel_web_listening_disabled, web_listening_disabled`.

---

## ۴) Config، کلیدها و فلگهای لو رفته

| مورد | مقدار/نام |
|---|---|
| کلیدهای `NEXT_PUBLIC_*` | `CH_API_BASE_URL, AGORA_KEY, PUBNUB_ORIGIN/PUBLISH_KEY/SUBSCRIBE_KEY, RECAPTCHA_SITE_KEY, GIPHY_API_KEY, MARKER_IO_KEY, CLUBHOUSE_BASE_URL, STATIC_ASSET_CDN_URL, IS_PROD, IS_STAGING, GCAL_EVENT_BASE_URL, DEFAULT_APP_INSTALL_LINK, PRIVACY_POLICY_URL, TOS_URL, TWITTER_USERNAME_BASE_URL, ZENDESK_HIDDEN_HOUSE_MEMBERSHIP_URL` |
| Agora AppID (prod) | `938de3e8055e42b281bb8c6f69c21f78` (+ staging `3489b00d5d104a45a00513316a32d3e4`) |
| PubNub (prod) | origin `clubhouse.pubnubapi.com`، publish `pub-c-c1276215-…`، subscribe `pub-c-6878d382-…` (+ یک کلید staging) |
| reCAPTCHA v3 sitekey | `6Lf8IJcsAAAAAHr6Puq4KiD0A7jnz0ndgJUihuN2` (اسکریپت با window key `__ch_recaptcha_v3`) |
| goliveUrl | `https://golive.clubhouse.com` — پلتفرم stream/live جدا (Jumbotron؛ دامنههای `liveonjumbotron`/`talkisfun` هم به prod سوییچ میشوند) |
| branchUrl | `https://clubhouse.app.link/web-open` |
| **فلگهای دیباگ داخلی** | `enableAuthApiBypass` و `enableAuthApiBypass.authApiOverrides` (بایپس پاسخهای API برای تست) + `enableMicPermissionBypass`؛ همه در window با پیشوند `__ch_` (مثل `__ch_actions`, `__ch_cache`) — در پروداکشن فقط از devtools قابل ست کردن، سطح ریسک ابزار داخلی QA |
| staff_token | پارامتر اختیاری در `web_listener_join/active_ping/leave` — مسیر پرسنلی وب |

⚠️ فاصلهٔ مهم: هیچ کد **karma** در کل باندل وب نیست (صفر match) — کارما در وباپ رسمی وجود ندارد و آشفتگی `/karma` ریدایرکت به support تأییدش میکند.

---

## ۵) منطق سامانه‌ها در سطح وب

- **Mic queue (دست بلند کردن):** در وب `AUDIENCE_REPLY = audience_reply {channel, raise_hands, unraise_hands:!raise_hands}` است؛ سیاست اجازه با `handraise_permission` (enum چهارحالتهٔ بالا) از پاسخ create_channel/join میآید؛ `is_handraise_available/is_automatic_speaker_approval_available` UI را گیت میکند. become_speaker تنها مسیر بالا آمدن روی سن وب است.
- **Guest (شنوندهٔ مهمان بدون اکانت):** کل فلو path-param است: `guest_join_channel/<channel>/<guestId>/<expTime>` → `guest_active_ping/<guestUserId>/<channelId>/<guestId>/<expTime>` → `guest_leave_channel/…` + `record_guest_action_trails {action_trails, guest_user_id}`. تله‌متری مخصوص: `logOneTapWebJoin {channelId, expTime, guestId, guestUserId, isRejoin, sessionId}` → یعنی rejoin با همان ۴تایی path قابل است. هیچ توکن اکانتی نمیخواهد (کلاینت public).
- **Web listener (شنوندهٔ وب با دعوت‌نامه):** `web_listener_join {invite_code, name, recaptcha_token, session_id, [staff_token]}`؛ error `channel_web_listening_disabled` باعث skip-retry میشود؛ ping/leave با `session_id` (+staff_token اختیاری).
- **Friend zone:** endpoint `get_friend_zone_match {user_id?}` با کش localStorage کلید `ch_fof_match` — یعنی نتیجه per-user کش میشود و رفرش مکرر نیاز نیست.
- **Convo Plus (مکالمهٔ صوتی async):** مدل «segment»: رکورد صوتی (MP4/WEBM) آپلود multipart با `client_segment_id/segment_batch_id` → پخش next/previous-segment → واکنش ایموجی و mark_listened → پرسش AI با `ask_question_about_conversation {conversation_id, prompt}` و `ask_question_about_me`. `conversation_subscription_limit` سقف اشتراک مکالمه است. ورود از طریق `/redeem_invite_link` (Convo Beta).
- **Clip/Replay در وب:** `get_replay_channel/<id>` و `get_replay_channel_chunk/<id>/<chunk>` (هر دو GET، کلاینت public) + صفحهٔ `/clips/[clipId]`؛ ساخت کلیپ جدید در وب نیست (فقط پخش). `is_replay_enabled` در create_channel و `disable_channel_clips` سمت اپ کنترلش میکند.
- **هاس‌پیچ / دعوت:** چهار Generation لندینگ دعوت (`/i/[slug]`, `/c/join`, `/j/join`, `/ch2/invite`) + RSVP عمومی رویداد هاوس با enum چهارحالته.
- **تله‌متری:** همهٔ رفتارها با `record_action_trails {action_trails[]}` و heartbeat `/__log {event, window_id, content_data, event_data}`.

## ۶) نتیجهٔ گیری نسبت به اسکن قبلی
۱. ~۲۰ endpoint تازه مستند شد (گست، وب-آدیت، خانوادهٔ convo، friend zone، edge stories، replay، auth وب، تله‌متری).
۲. Karma در وب صفر است؛ clip فقط پخش است؛ friend zone فقط یک endpoint خواندنی با کش محلی.
۳. هیچ GraphQL/socket مستقیم؛ realtime = PubNub + Agora با کلیدهای هاردکد (استخراج شد).
۴. Route table کامل با مسیرهای پنهان: `/host-hub`, `/auto-redirect-test`, ۷ لندینگ fraternity، خانوادهٔ invite.
۵. فلگهای دیباگ (`enableAuthApiBypass`, `enableMicPermissionBypass`, `__ch_*`) فقط ابزار QA درون‌صفحهای هستند و از سرور قابل فعالسازی نیستند.

قانون رعایت شد: فقط GET عمومی و دانلود asset؛ هیچ POST/action/لاگین انجام نشد.


---

---
# پیوست ه — گزارش امنیتی وباپ / اندروید / کلابدک مجزا


# گزارش اسکن امنیتی سمت کلاینت — clubhouse.com

**دامنه:** فقط حفرههای سمت کلاینت (آرتیفکتهای استاتیک Next.js در `/tmp/chweb/` + هدرهای GET واقعی سایت). buildId: `Y2QCsxqwmXMN-I_byRDW_`
**روش:** فقط GET عمومی، بدون لاگین، بدون ارسال درخواست مهاجمه به APIها. هیچ endpoint فعالی فقط با ارسال درخواست تست نشده — استفاده از کلمه «بدون احراز» یعنی «بدون هیچ توکن/پارامتر احراز در کد فراخوانی»، نه آزمون سرور.
**تاریخ:** ۲۵ دسامبر ۲۰۲۶

---

## ۱. فلگهای دیباگ bypass ( شدت: بالا )

فایل شواهد: `__next_static_chunks_29cw9s6i7492c.js`

- `enableAuthApiBypass:!1,enableMicPermissionBypass:!1,authApiOverrides:[]` — پیشفرض خاموش و ذخیرهشده در استور (`get enableAuthApiBypass(){return new d().get(...)}`)، پس از ریلود بازنشانی نمیشود.
- **چه چیزی دور زده میشود:**
  - `enableAuthApiBypass`: لایه API یک `bypass` دارد — `bypass({data,endpoint,method,params}){ if(!r.H.enableAuthApiBypass) return {bypass:!1}; ... r.H.authApiOverrides.find(r=>r.endpoint===t&&r.method===n ...)` — یعنی وقتی فعال باشد، درخواستهای API با «پاسخهای شبیهسازیشده» از `authApiOverrides` پاسخ داده میشوند و به سرور نمیرند (حالت کالکشن/دموی آفلاین).
  - `enableMicPermissionBypass`: همراه با `showMicScrim:!1` و `BETA_PROTOTYPE_DEFAULT_SETTINGS_OVERRIDES` فعال میشود — دور زدن گیت مجوز میکروفون در UI وب (زمانی که میکروفون در سطح مرورگر اجازه داده نشده، محدودیت UI حذف میشود). دورزدن کامل مجوز OS نیست.
- **فعالساز در کد:** `ez.H.enableAuthApiBypass=!0,ez.H.enableMicPermissionBypass=!0,ez.H.authApiOverrides=n` فقط وقتی `e=eq[r]` (کالکشن تنظیمشده) موجود باشد — یعنی مسیر کالکشن/بتا.
- **ریسک:** فلگها در localStorage استور ذخیره میشوند؛ دستکاری دستی از کنسول (بدون تغییر باینری) میتواند API-bypass را فعال کند و رفتار کلاینت را از حالت سرور منحرف سازد. شدت «بالا» برای دستکاری UX/امنیت کلاینت؛ تأثیر مستقیم سروری **UNVERIFIED**.

## ۲. window.__ch_* ( شدت: کم )

سطح HTML صفحات (`pg_home.html`, `pg_signin.html`, `pg_host-hub.html`, `prof.html`): کانتینرهای DOM با id/نامهای `__ch_deeplink_subview`، `__ch_interstitial_container`، `__ch_overlay`، `__ch_smart_toast`، `__ch_squircle(_path_container)`، `__ch_feed_container`.
داخل چانک: `__ch_recaptcha_v`، `__ch_record_debug_value`، `__ch_query_param_update`، `__ch_storage_update`، `__ch_update_header_title`، `__ch_pwa_styles`، `__ch_instant_hallway_snap_scroll`.
**نتیجه:** اینها hookهای داخلی وباپ (نه API عمومی) هستند — نقاط دستکاری اعلان/عمق لینک/توکن reCAPTCHA از کنسول. نفوذپذیری مستقل نیستند؛ کم.

## ۳. Endpointهای بدون احراز در کد فراخوانی ( شدت: متوسط — تأثیر سروری UNVERIFIED )

`__next_static_chunks_29cw9s6i7492c.js`:
- **مسیر مهمانِ گوشدادن (join path):**
  - `WEB_LISTENER_JOIN`: `POST {invite_code, name, recaptcha_token, session_id, ...staff_token?}` — احراز از طریق `recaptcha_token` + `session_id`، بدون کوکی کاربر. یعنی ورود مهمان صرفاً با توکن reCAPTCHA سمت کلاینت گیت میشود.
  - `WEB_LISTENER_ACTIVE_PING` و `WEB_LISTENER_LEAVE`: فقط `{session_id, staff_token?}` — هیچ توکن احراز کاربر.
  - `GET_HIGHLIGHT = /web_api/get_highlight/${e}/`، `GET_REPLAY_CHANNEL[_CHUNK] = /web_api/get_replay_channel/${e}[/${t}]` — شناسه در path، بدون پارامتر احراز در کد.
  - `LOG: "/__log"` — endpoint لاگ عمومی.
  - `JOIN_WEB_LISTENING_CHANNEL: /web_api/join_channel/${e}/` و `JOIN_CHANNEL` با `{channel}`.
- **دعوتنامهها:**
  - `JOIN_CONVO_BETA: "/redeem_invite_link"` با `{invite_code, phone_number, email, source}` (`sendAsFormData:!0`).
  - `SOCIAL_CLUB_INVITE: "/join_social_club_from_invite"` با `{phone_number, invite_code}`.
  - `GET_INVITE_CONVERSATION: "/web_api/get_invite_conversation"` — فقط با شناسه/کد دعوت.
- **احراز پیامکی وب:** `start_phone_number_web_auth` / `complete_phone_number_web_auth {phone_number, verification_code, web_rc_token, invite_code}` / `resend_phone_number_auth {phone_number, tokens:{web_rc_token}}` — گیت کد تأیید با `web_rc_token` (reCAPTCHA وب). نرخسنجی و امکان enumerate شماره/کد **UNVERIFIED** (تست نشد).

## ۴. کلیدهای لو رفته در باندل ( شدت: متوسط )

همه در `__next_static_chunks_29cw9s6i7492c.js` (سختکد شده، مستقل از env):
| کلید | مقدار |
|---|---|
| Agora App ID | `3489b00d5d104a45a00513316a32d3e4` |
| PubNub publish | `pub-c-c1276215-1562-4329-ad65-ba7889a6f6dc` |
| PubNub subscribe | `sub-c-0199cb66-9ec6-11ea-9123-e6a08f73ae22` |
| PubNub origin | `clubhouse.pubnubapi.com` |
| reCAPTCHA site key | `6Lf8IJcsAAAAAHr6Puq4KiD0A7jnz0ndgJUihuN2` |
| Giphy API key | `SRLj4jEX3SL4TDpxmVyGKBR96NjFv4Nx` |
| Marker.io key | `6362b73aade6d7dd1975e893` |

Agora App ID و PubNub subscribe key ماهیتاً عمومی/کلاینتاند اما پابلیش PubNub اگر با channelهای نامحدود استفاده شود میتواند انتشار پیام دهد (قابل بلاک در پنل PubNub — **UNVERIFIED** که restricted است). هیچ سرور secret (sk_live/AKIA و امثال آن) یافت نشد.

## ۵. مسیرهای پنهان ( شدت: کم )

`buildManifest.js` (routes ثبتشده):
- `/host-hub` — صفحه پنهان از ایندکس: `metaProps.no_index:true` (شواهد در `pg_host-hub.html`). با GET عادی 200 برمیگرداند (تأیید شد).
- `/auto-redirect-test` — صفحه تست در پروDUCTION باندل.
- `/j/join/[inviteCode]`، `/invite/[inviteCode]`، `/ch2/invite/[inviteCode]`، `/i/[slug]/[inviteCode]` — چهار مسیر موازی دعوتنامه.
- لندینگهای «fraternity»: **هیچ رشتهای با این نام در هیچ آرتیفکتی یافت نشد** — ادعای وجودشان **UNVERIFIED** (فقط مسیرهای بالا در buildManifest موجودند).

## ۶. کنترلهای هدر — GET واقعی سایت ( شدت: متوسط )

`curl -sI https://www.clubhouse.com/` (و `/host-hub` و یک chunk استاتیک):
- **موجود و درست:** `x-frame-options: DENY`، `x-content-type-options: nosniff`، `referrer-policy: strict-origin-when-cross-origin`، `cross-origin-opener-policy: same-origin`، کوکی `__cf_bm` با `HttpOnly; Secure; SameSite=None; Partitioned`، `csrftoken` با `SameSite=Lax; Secure`.
- **مفقود:**
  - `Content-Security-Policy` — **هیچ پاسخی CSP ندارد** (بحرانیترین فقره هدر؛ با وجوداین چون اسکریپتها self-hosted اند، کاهش ریسک دارد).
  - `Strict-Transport-Security` (HSTS)، `Permissions-Policy`، `Cross-Origin-Resource-Policy` — همه مفقود.
- نکته: `/` پاسخ `cache-control: public, max-age=14400` دارد که برای صفحه پویا/لاگینمحور نامتعارف است (صفحه از CF کش عمومی میشود؛ pg_home.html نشان میدهد `webAnalytics.windowId` per-request در HTML است — ریسک واقعی کم، اما قابل بهبود).

## ۷. جعلیپذیری دعوتنامه / دیپلینک ( شدت: متوسط )

- `redeem_invite_link` و `join_social_club_from_invite` هر دو صرفاً `invite_code` را در POST میبرند؛ کد دعوت یک رشته قابل حدس/دستکاری از URL مسیر (`/i/[slug]/[inviteCode]` و مشابه) است. اعتبارسنجی سمت سرور (یکبارمصرف بودن، امضا) **UNVERIFIED**.
- دیپلینک: URLهای نصب `https://clubhouse.app.link/app?%24deeplink_path=<route>&%24fallback_url=...` در `__NEXT_DATA__` همه صفحات ساخته میشوند؛ مقدار `%24deeplink_path` از روت صفحه میآید. جعلی `deeplink_path` میتواند کاربر را به مسیر دلخواه داخل اپ بفرستد — قابلیت اهرم (open-redirect در اپ) **UNVERIFIED** و به رفتار Branch SDK بستگی دارد.
- `staff_token` پارامتر اختیاری در join/ping/leave است — اینکه مقدارش چطور تولید/اعتبارسنجی میشود در باندل یافت نشد (**UNVERIFIED**).

---

## خلاصه شدت
- **بحرانی:** — (هیچ یافته تأییدشده بحرانی سمت کلاینت)
- **بالا:** فلگهای `enableAuthApiBypass`/`enableMicPermissionBypass` با استور ماندگار و مسیر فعالسازی در کد
- **متوسط:** CSP/HSTS/Permissions-Policy مفقود؛ کلیدهای Agora/PubNub/Giphy/reCAPTCHA هاردکد؛ endpointهای مهمان/دعوت بدون احراز در کد فراخوانی؛ جعلیپذیری invite_code/deeplink_path
- **کم:** window.__ch_*؛ `/auto-redirect-test` و `/host-hub` پنهان؛ cache-control عمومی صفحه اصلی

## موارد UNVERIFIED
1. اثر واقعی bypass فلگها روی سرور (فقط مسیر کلاینت تأیید شد)
2. محدودیت publish key PubNub
3. نرخسنجی/enumeration در auth پیامکی و endpointهای مهمان
4. یکبارمصرف/امضای invite_code
5. اهرم deeplink_path در اپ موبایل
6. لندینگهای «fraternity» (در آرتیفکتها یافت نشد)

# گزارش اسکن امنیتی APK کلابهاوس

**موضوع:** `clubhouse-26.12.08.xapk` — پکیج `com.clubhouse.app`
**نسخه:** versionName `26.12.08` / versionCode `1039613` — minSdk `32`، targetSdk `37` (compileSdk 37)
**تاریخ اسکن:** 2026-12-25 — **روش:** ایستا و غیرتهاجمی فقط-خواندنی (بدون هیچ درخواست GET/POST به سرورهای کلابهاوس)
**ابزار:** androguard 4.1.4 + apkInspector (موجود در محیط)، تجزیه AndroidManifest.xml و resources.arsc، اسکن بایت‌سطحی ۵ فایل DEX
**محل باز‌شده:** `/root/clubhouse-xapk/` (base = APK اصلی، xapk/ = ۲۲ اسپلیت)

**شواهد خام:** `/root/clubhouse-xapk/audit_scan_evidence.txt`، `/root/clubhouse-xapk/manifest_decoded.xml`، `/root/clubhouse-xapk/nsc_decoded.xml`

---

## ۱. محدودیت‌ها و صادق‌گویی درباره کد رمزشده

- کد تحت **obfuscation شدید DexGuard** است: نام کلاس‌ها به شناسه‌های بی‌معنی (مثل `Lwi;`، `CgBRfBglC`، `psUtGsditfPMwWD`) و بخش بزرگی از رشته‌ها به‌نظر string-encrypt شده می‌آیند. **ادعای «~۲۰ فایل DexGuard رمزِ قابل بازگشایی نیست» در پوشه فعلی تأیید نشد (UNVERIFIED):** در XAPK استخراج‌شده فقط ۵ فایل DEX معمولی در `base/` وجود دارد و هیچ فایل DEX/JAR جداگانه‌ی رمزشده‌ای پیدا نشد؛ اما به‌دلیل obfuscation، بازسازی منطق سطح روش‌ها ممکن نیست و تحلیل محدود به string-pool و مراجع API است.
- اپ اصلی Kotlin است اما `base/assets/index.android.bundle` یک **باندل React Native** هم هست (Hyperview) که جداگانه اسکن شد.

---

## ۲. یافته‌ها با شدت

| # | یافته | شدت |
|---|---|---|
| ۱ | نبود Certificate Pinning | **متوسط‌رو به بالا (Medium-High)** |
| ۲ | networkSecurityConfig ناقص — مسدودسازی cleartext تنظیم نشده | **متوسط (Medium)** |
| ۳ | دیپ‌لینک جعل‌پذیر: scheme سفارشی `clubhouse://` + Branch | **متوسط (Medium)** |
| ۴ | ۳۱ intent-filter با scheme `http://` در مانیفست | **کم (Low)** |
| ۵ | WebViewهای SDK شخص ثالث (JS enabled / JS bridge / file access) | **کم (Low)** |
| ۶ | کلیدهای سمت‌کاربر جاسازی‌شده در DEX | **اطلاعاتی (Info)** |

### یافته ۱ — نبود Certificate Pinning (Medium-High)
- کلاس OkHttp `CertificatePinner` در هر ۵ DEX حاضر است، اما **هیچ pin ثبت‌شده‌ای وجود ندارد**: صفر مورد رشته‌ی pin در قالب `sha256/<base64>` (تنها `sha256/` موجود یک توکن استایل Hyperview است، `classes2.dex` آفست 8402259). رشته‌های `getCertificatePinner`/`setCertificatePinner` صرفاً نام API هستند.
- پیاده‌سازی سفید‌لیست گواهی هم نیست: تنها استفاده از trust manager در کلاس `Lwi;` (classes2.dex) صرفاً wrapper استاندارد `X509TrustManagerExtensions.checkServerTrusted` است و هیچ مقایسه‌ای با گواهی انتظاری انجام نمی‌دهد.
- `networkSecurityConfig` هم شامل `<pin-set>` نیست (فایل کامل: `nsc_decoded.xml`).
- **اثر:** MITM با CA معتبر (نصب‌شده روی دستگاه) ترافیک API/realtime را رصد/دستکاری می‌کند.

### یافته ۲ — networkSecurityConfig ناقص (Medium)
`res/xml/network_security_config.xml` (ارزش resource `@7F17000A`) فقط شامل این است:
```xml
<network-security-config>
  <debug-overrides>
    <trust-anchors>
      <certificates src="system"/>
      <certificates src="user"/>
    </trust-anchors>
  </debug-overrides>
</network-security-config>
```
- `cleartextTrafficPermitted` **هیچ‌جا تنظیم نشده**؛ وقتی NSC حاضر باشد، پیش‌فرض `true` است (رفتار targetSdk≥28 فقط در غیاب NSC اعمال می‌شود). یعنی ترافیک HTTP رمز‌نشده در بیلد ریلیز مجاز است.
- `usesCleartextTraffic="true"` در مانیفست نیست (خوب)، اما با وجود NSC این ویژگی نادیده گرفته می‌شود و NSC حاکم است.
- `debug-overrides` به CA کاربر در حالت debug اعتماد می‌کند — بیلد ریلیز debuggable نیست، پس اثر عملی ندارد.
- از طرف دیگر، در ۵ DEX هیچ URL واقعی `http://` سرویس‌یافتنی نیست (فقط noise کتابخانه‌ای) — پس استفاده فعال از cleartext **احتمالاً نیست**، اما سیاست صریحاً آن را نمی‌بندد.

### یافته ۳ — دیپ‌لینک جعل‌پذیر (Medium)
- اکتیویتی اصلی `com.clubhouse.android.ui.ClubhouseActivity` با `exported="true"` و **۱۱۶ intent-filter** (شواهد: `manifest_decoded.xml`).
- **۱۵ فیلتر با scheme سفارشی `clubhouse://`** برای hostهای: `room`، `replay`، `house`، `explore`، `explore-houses`، `all_events`، `onboarding`، `settings`، `hyperview`، `yoti`، `twitter`، `instagram`، `native-redirect`، `auth-redirect`، `link-accounts`/`link-native-accounts`. هر اپی روی دستگاه می‌تواند `clubhouse://auth-redirect` یا `clubhouse://hyperview` را با پارامتر دلخواه بسازد — در نبود بازسازی کد (به‌دلیل DexGuard) توانستن تأیید پارامترها در سمت اپ UNVERIFIED است.
- **Branch:** فیلتر `android:autoVerify="true"` برای `https://clubhouse.app.link` (لینک/Branch دعوتنامه) + کلید `key_live_nk5cHBlBiqGQwtxgJzoFWmfmxqjZ8dPN` در `classes.dex`. autoVerify برای app.link تنها با تأیید Asset Links سمت دامنه معتبر می‌شود (بررسی سمت سرور خارج از محدوده). فیلترهای `clubhouse://` بدون autoVerifyاند و از هر اپی قابل فراخوانی‌اند.
- OAuth redirect receiver (`net.openid.appauth.RedirectUriReceiverActivity`, exported=true) callbackهای `clubhouse://twitter` و `clubhouse://instagram` را می‌پذیرد — در اندروید، هر اپی می‌تواند این scheme را intercept کند (سطح تهدید استاندارد custom-scheme OAuth).
-_receiverهای دیگر exported=true عمدتاً استاندارد SDKها هستند (FirebaseInstanceIdReceiver، DiagnosticsReceiver/ProfileInstallReceiver androidx) — ریسک پایین.

### یافته ۴ — scheme http در مانیفست (Low)
۳۱ intent-filter با `android:scheme="http"` (مثل `http://www.clubhouse.com/room/...`)، عمدتاً جفتِ فیلترهای https برای App Links. این‌ها فقط مالکیت URL را اعلام می‌کنند نه انتقال داده، ولی با یافته ۲ (سیاست cleartext باز) هم‌راستاست.

### یافته ۵ — WebView (Low)
فراخوانی‌های واقعی مکان‌یابی‌شده در بایت‌کد (کلاس فراخوان → API):
- `io.branch.referral.g` → `setJavaScriptEnabled` + `loadDataWithBaseURL` (همه در SDK Branch)
- `com.google.android.recaptcha.internal.zzcc` → `setJavaScriptEnabled` + `addJavascriptInterface`
- `com.stripe.android.connect.webview.StripeConnectWebView` → `setJavaScriptEnabled` + `addJavascriptInterface`
- `com.surveymonkey.surveymonkeyandroidsdk.SMFeedbackFragment` → `setAllowFileAccess` + `setJavaScriptEnabled` + `loadDataWithBaseURL`
- `rt`/`v0a` (obfuscated، Hyperview) → `loadDataWithBaseURL`
هیچ `setAllowUniversalAccessFromFileURLs` یافت نشد. `addJavascriptInterface`ها داخل SDKهای Google reCAPTCHA و Stripeاند (الگوی استاندارد خودشان)؛ اپ خودش bridge عمومی ثبت نکرده است — اما با obfuscation، وجود bridge در کد پنهان UNVERIFIED است.

### یافته ۶ — توکن‌ها و کلیدها (Info)
| توکن | محل | ارزیابی |
|---|---|---|
| `key_live_nk5cHBlBiqGQwtxgJzoFWmfmxqjZ8dPN` | classes.dex | Branch live key — عمومی سمت‌کاربر |
| `pk_live_51SnOrRQ6PE05PzmL...` + `pk_test_51Spe3wLy7ooN5XGB...` | classes3.dex | Stripe publishable key — عمومی |
| `pub-c-6878d382-5ae6-4494-9099-f930f938868b` | classes.dex | PubNub publish key — عمومی |
| `938de3e8055e42b281bb8c6f69c21f78` | classes.dex | Agora App ID (سازگار با شناسه شناخته‌شده کلابهاوس) — App ID محرمانه نیست؛ token RTC پیدا نشد (احتمالاً string-encrypt) |
| `6LcNAMYaAAAAAKDxm-jPPMrJvh_VTiWyWy4D9jp3` | classes.dex | reCAPTCHA site key — عمومی |
| Sentry DSN `https://18e5c1...6471@o325556.ingest.sentry.io/5714142` | manifest meta-data | در خود APK به‌صورت ردآکت‌شده/placeholder ذخیره شده (طول واقعی رشته همین است) — DSN کامل جاسازی نشده |
| Firebase/Google `AIza...`، `secret_`، `sk_live`، JWT (`eyJ...`) | — | **هیچ‌کدام یافت نشد** (احتمالاً DexGuard string-encryption یا فقط سرور-سمت) |

---

## ۳. کنترل‌هایی که سالم‌اند (نکات مثبت)

- `allowBackup="false"` ✔
- `debuggable` تنظیم نشده (false در ریلیز) ✔
- `extractNativeLibs="false"` ✔
- همه ContentProviderها exported=false (شامل FileProviderهای اپ) ✔
- `ChannelBroadcastReceiver` و `PushListenerService` exported=false ✔
- هیچ URL واقعی `http://` سرویس در DEXها (فقط noise) ✔
- signature stamp «com.android.stamp.source=https://play.google.com/store» — بیلد رسمی Play Store

## ۴. دسترسی‌های خطرناک‌نسبت (خارج از ۶ یافته، Info)

`READ_CALL_LOG` و `READ_PHONE_STATE` برای اپ چت صوتی غیرمنتظره‌اند و ارزش پیگیری دارند؛ `DETECT_SCREEN_RECORDING`/`DETECT_SCREEN_CAPTURE` حفاظتی‌اند. لیست کامل ۲۹ مجوز در گزارش بالا ثبت شد.

## ۵. پیشنهادهای اصلاحی

1. افزودن pin-set در NSC یا `CertificatePinner` با pinهای واقعی به ‌همراه پشتیبانی چرخش گواهی (یافته ۱، ۲).
2. `<base-config cleartextTrafficPermitted="false">` در NSC (یافته ۲).
3. اعتبارسنجی پارامترهای دیپ‌لینک `clubhouse://` (به‌خصوص `auth-redirect`، `native-redirect`، `hyperview`) در برابر ورودی از اپ‌های دیگر (یافته ۳).
4. حذف schemeهای `http://` از مانیفست (یافته ۴).

# گزارش اسکن امنیتی Clubdeck 2.6.5 (Electron)

**تاریخ:** 2026-12-25 · **نسخهٔ Electron:** 12.0.0 / Chromium 89.0.4389.69 (استخراج از `Clubdeck.exe`)
**منبع تحلیل:** نصاب `Clubdeck.Setup.2.6.5.exe` → `$PLUGINSDIR/app-64.7z` → `resources/app.asar`
**مسیرهای کاری:**
- باندل اصلی: `/root/rea3/clubdeck/app/resources/app.asar` (نصب‌شده در wine: `~/.wine64/.../Programs/Clubdeck`)
- کد استخراج‌شده: `/root/rea3/clubdeck/asar/` (main.prod.js ≈۱.۱۷MB + dist/renderer.prod.js)
- نسخهٔ دیکد‌شدهٔ جدول رشته‌ها: `/root/rea3/clubdeck/out/main.decoded.js` و `renderer.decoded.js` (۴۱,۸۳۵ رشته)
- کلیدها و روت‌ها: `/root/rea3/clubdeck/out/clubdeck_keys.txt` (۴ کلید) و `clubdeck_routes.txt` (۲۶۱ روت API)

باندل‌ها با javascript-obfuscator مخفی‌سازی شده‌اند؛ جدول رشته (`a0_0x397f` در main با آفست `0x187` و چرخش ۲۳۶مرحله‌ای تأییدشده با checksum `0x2a03e`، و `a0_0x4389` در renderer با آفست `0x122` و چرخش ۱۹۱مرحله‌ای checksum `0xd6c99`) به‌طور کامل دیکد شد و تمام شواهد زیر از کد دیکد‌شده استخراج شده است.

---

## ۱) پیکربندی webPreferences — شدت: بحرانی (Critical)

**شاهد (main.prod.js، سازندهٔ پنجرهٔ اصلی):**
```js
new BrowserWindow({
  'webPreferences': {
    'nodeIntegration': true,          // !0x0
    'enableRemoteModule': true,       // !0x0
    'webviewTag': true,               // !0x0
    'contextIsolation': false,        // !0x1
    'spellCheck': false,
    'zoomFactor': 0.75
  }
});
```
- `nodeIntegration: true` + `contextIsolation: false` → پردازهٔ رندرر دسترسی کامل به Node دارد (در renderer.decoded.js دقیقاً یک `require("electron")` دیده می‌شود؛ با nodeIntegration هر `require` در دسترس است).
- `enableRemoteModule: true` → رندرر می‌تواند از طریق remote به ماژول‌های main (fs, shell, …) دسترسی مستقیم داشته باشد.
- پارامتر `sandbox` تنظیم نشده — در Electron 12 پیش‌فرض بدون sandbox است (رشتهٔ 'sandbox' در باندل فقط در جدول رشته است، نه پیکربندی).
- **نتیجه:** هر تزریق اسکریپت (XSS) در رندرر = اجرای کد با دسترسی کامل Node در سطح کاربر (خواندن/نوشتن فایل، اجرای فرمان). محتوای ریموت (نام کاربران، پیام‌ها، embedها) در همین رندرر رندر می‌شود.

## ۲) بارگذاری محتوای ریموت در BrowserWindow — شدت: متوسط

**شاهد:** تنها `loadURL` پنجرهٔ اصلی محلی است:
```js
win["loadURL"]("file://"["concat"](__dirname,'/index.html'))
```
- هیچ `loadURL` ریموتی در main وجود ندارد (خوب). اما:
- `webviewTag: true` فعال است (سطح حملهٔ اضافی، حتی اگر tag در رندرر رندر مصرف مستقیم نداشته باشد).
- **بدون هندلر `will-navigate`** و **بدون `setWindowOpenHandler`** (صفر hit) — ناوبری پنجره محدود نشده.
- **`new-window` → openExternal بدون اعتبارسنجی scheme:**
```js
win['on']("new-window", function(e, url){ e['preventDefault'](); shell["openExternal"](url); });
```
هر URL هدف (شامل `file://` یا schemeهای دلخواه) بدون فیلتر به سیستم‌عامل سپرده می‌شود — شدت: متوسط/بالا بسته به سناریو.
- embed ریموت: iframe گیفی در رندرر (`allow="encrypted-media"`, `referrerPolicy="no-referrer-when-downgrade"`).

## ۳) IPCهای expose شده — شدت: بالا (در ترکیب با بند ۱)

- **۲۳۰+ کانال `ipcMain.handle`** با نام‌های عملیاتی کامل اکانت: `initClubhouse`, `requestMobileAuth`, `completeMobileAuth`, `logout`, `joinChannel`, `sendChannelMessage`, `sendChatMessage`, `block`/`unblock`, `followUser`, `createClub`/`deleteClub`, `addClubAdmin`, تمام عملیات Social Club، ریپلی (`saveReplay`, `downloadReplayAudio`, `getReplayChunk`), آپدیت (`checkForUpdate`) و … (فهرست کامل در شواهد جلسه؛ ~۲۳۰ کانال).
- چون contextIsolation خاموش است، هر اسکریپت تزریق‌شده در رندرر می‌تواند همهٔ این کانال‌ها را با هویت کاربر صدا بزند → کنترل کامل اکانت Clubhouse و اجرای عملیات مدیریتی هاوس.
- `allowRendererProcessReuse=false` و `app.setAppUserModelId("com.tenpercent.clubdeck")` نیز در main ثبت شده است.

## ۴) کلیدهای جاسازی‌شده در asar — شدت: بالا

| کلید | مقدار | محل |
|---|---|---|
| Agora App ID | `938de3e8055e42b281bb8c6f69c21f78` | main (کانفیگ پروفایل: `'agoraKey': "938de3e8055e42b281bb8c6f69c21f78"`) |
| Amplitude (سروری، `@amplitude/node`) | `37b8f15903f99f12e6167793e51386c7` | main: `require('@amplitude/node')["init"]("37b8f15903f99f12e6167793e51386c7")` |
| PubNub sub / pub | `sub-c-a4abea84-9ca3-11ea-8e71-f2b83ac9263d` / `pub-c-6878d382-5ae6-4494-9099-f930f938868b` (origin `https://clubhouse.pubnub.com`) | main کانفیگ پروفایل |
| Giphy API key | `omgKVj9HV95WdRo8pbPvznWw0UqLPbdf` | renderer: `new GiphyFetch("omgKVj9HV95WdRo8pbPvznWw0UqLPbdf")` |
- کلاینت‌های Agora/PubNub در `app.asar.unpacked/node_modules/agora-electron-sdk` باینری‌شان خارج asar است.
- با این کلیدها هر کسی می‌تواند telemetry جعلی Amplitude بفرستد، به PubNub کانکت شود (محدودیت‌ها به گرانت PAM سرور وابسته است) و Giphy را سوءاستفاده کند.

## ۵) ذخیرهٔ توکن روی دیسک — شدت: بحرانی

**شاهد (main.decoded.js):**
```js
profilePath = path.join(app.getPath("userData"), "profile.json");
...
profile["tokens"] = { 'access': ..., 'auth': ..., 'refresh': resp["refresh_token"] };
...
JSON.stringify(profile, null, 2) → fs.writeFileSync(profilePath, data, "utf8");   // بدون رمزنگاری
```
- در startup: `JSON.parse(readFileSync(profilePath))` → `token = tokens.auth`, `userId`, `deviceId`.
- **هر سه توکن (access/auth/refresh) plaintext در `%APPDATA%/Clubdeck/profile.json`** — بدون Keychain/DPAPI/Credman.
- رمزنگاری ncrypt-js فقط در یک نقطهٔ خاص استفاده شده و کلیدش هاردکد است:
```js
const NCrypt = require("ncrypt-js");
const c = new NCrypt("ncrypt-js");            // کلید secret = رشتهٔ لفظی "ncrypt-js"
const out = c.decrypt(data.version, "Something went wrong, please try again!");
```
- قبلاً در گزارش‌های قدیمی «electron-json-storage + ncrypt» ذکر شده بود؛ در نسخهٔ ۲.۶.۵ مسیر اصلی ذخیره، `writeFileSync` مستقیم روی `profile.json` است و `electron-json-storage` فقط require شده. حفاظت رمز عملاً صفر است.

## ۶) remote module — شدت: بالا

- `'enableRemoteModule': !0x0` در webPreferences (بند ۱). در Electron 12 این یعنی رندرر با `electron.remote` به آبجکت‌های main (از جمله `app`, `fs` از طریق ماژول‌ها) دسترسی دارد. ترکیب با XSS = RCE کامل.

## ۷) مکانیزم آپدیت — شدت: متوسط

**شاهد:**
- `resources/app-update.yml`:
```yaml
provider: generic
url: https://www.clubdeck.app/release/
updaterCacheDirName: clubdeck-updater
```
- electron-updater 4.6.1؛ در main علاوه بر autoUpdater، یک چک دستی axios انجام می‌شود:
```js
axios.get("https://www.clubdeck.app/release/version.json?v=" + Math.random())
```
- `checkSignature` جزو باندل است (مکانیزم داخلی updater)، اما در `app-update.yml` هیچ `publisherName` ثبت نشده → در ویندوز اعتبارسنجی امضای نصاب طبق پیکربندی انجام نمی‌شود؛ تنها اطمینان، HTTPS و امضای کد خود نصاب است.
- ارتقا: انتشار فایل آپدیت جعلی روی دامنه یا MITM شبکه (با نشستن روی کلاینت) + نبود pinning = نصب کد دلخواه. شدت: متوسط (وابسته به کنترل دامنه).

## ۸) افشای cookies/session — شدت: پایین

- احراز هویت با هدر توکن است، نه cookie: `headers["Authorization"] = "Token " + token` (+ `CH-DeviceId`, `CH-UserID`, `CH-AppVersion`, `CH-AppBuild`).
- `session.defaultSession` فقط برای بارگذاری extensionهای DevTools (React DevTools) استفاده شده؛ کوکی حساسی مدیریت نمی‌شود. ریسک اصلی افشا همان `profile.json` بند ۵ است.

## ۹) یافته‌های تکمیلی

- **Electron 12 / Chromium 89 (مارچ ۲۰۲۱)** — EOL؛ ده‌ها CVE شناخته‌شدهٔ Chromium بدون پچ. در ترکیب با nodeIntegration شدت کل را بالا می‌برد.
- **ضدMITM سمت کلاینت (ضدتحقیق):** با `get-ssl-certificate.get('clubhouseapi.com')` issuer گواهی چک و بین دو UA (`clubhouse/android` و CFNetwork iOS) سوییچ می‌شود؛ فقط کلاینت‌محور و دورزدنی.
- **Axios ^0.21.1** (قبل از فیکس CVE-2021-3749) — DoS با regex در followRedirects؛ شدت پایین.
- API base: `https://www.clubhouseapi.com/api` با ۲۶۱ روت (لیست: `clubdeck_routes.txt`)، timeout 60s روی کلاینت axios سروری.

## جدول خلاصهٔ شدت

| # | یافته | شدت |
|---|---|---|
| 1 | nodeIntegration=true + contextIsolation=false + sandbox خاموش | بحرانی |
| 5 | توکن‌های access/auth/refresh plaintext در profile.json | بحرانی |
| 3 | ۲۳۰+ کانال IPC از رندرر بدون ایزوله‌سازی | بالا |
| 6 | remote module فعال | بالا |
| 4 | کلیدهای Agora/Amplitude/PubNub/Giphy داخل asar | بالا |
| 2 | openExternal بدون فیلتر scheme + نبود will-navigate/setWindowOpenHandler | متوسط–بالا |
| 7 | آپدیت generic بدون publisherName (بدون pinning امضا در ویندوز) | متوسط |
| 9 | Electron 12 / Chromium 89 EOL | متوسط |
| 8 | افشای cookies/session | پایین |

**توصیه‌های کلیدی:** contextIsolation+preload و بستن remote؛ حذف nodeIntegration از رندرر؛ انتقال توکن‌ها به safeStorage/Keychain؛ فیلتر scheme در openExternal و setWindowOpenHandler؛ حذف کلیدهای ثابت از باندل؛ افزودن publisherName به app-update.yml و ارتقای Electron.


---

---
# پیوست و — شکافهای دور آخر


# audit-GAPS — دور آخر شکار شکاف (قابلیتهای کاربرمحور غایب در کاتالوگ)
تاریخ: 2026-12-25 · روش: مقایسهٔ string resources اندروید (resources.arsc/base + DEX)، باندل وب /tmp/chweb، و کلابدک دیکدشده با متن کامل clubhouse-FULL-CATALOG.md (متن، نه فقط جدول). هر مورد با شاهد verbatim از آرتیفکت. بدون حدس — موارد بیendpoint صریحاً «endpoint شناسایی نشد».

---

## ۱) اپ اندروید (منابع: /root/clubhouse-xapk/base/resources.arsc + classes*.dex)

### ۱-۱) Magical Room — 💥 بزرگترین شکاف
- شاهد رشته (DEX): `com/clubhouse/channels/ui/magicalroom/chat/MagicalRoomChatKt$MagicalRoomChat$blockedPillAvatarName$2`، `MagicalRoomActionBarViewState(isAnonymous=`، `MagicalRoomEmptyInvitePromptText.kt`، `MagicalRoomPreviousChatTranscript.kt`، `MagicalRoomSheetState(expansionState=`، `getShowMagicalRoomInviteFriendCta()Z`، `shouldDismissMagicalRoomInviteFriendCta`
- یعنی: یک مود اتاق با چت مخصوص، transcript قبلی چت، اکشن‌بار ناشناس و CTA دعوت دوست به اتاق خالی.
- وضعیت در کاتالوگ: صفر match عبارت `magical` در کل سند.
- endpoint احتمالی: از همین آرتیفکت شناسایی نشد (احتمالاً از همان خانوادهٔ channel/conversation کار میکند) — UNVERIFIED.

### ۱-۲) Backchannel به‌عنوان UI مستقل
- شاهد (arsc): `res/layout/fragment_backchannel_chat.xml`، `res/layout/fragment_backchannel_members.xml`، `res/drawable/ic_backchannel_notification.xml`، `res/drawable/ic_glyph_backchannel.xml`، `ic_glyph_backchannel_selected`
- کاتالوگ فقط «Backchannel» را به‌عنوان عدد enum `source: 24` آورده (بخش ۴-۳)؛ نه به‌عنوان قابلیت/endpoint.
- endpoint احتمالی: معادل همان خانوادهٔ conversation/DM کاتالوگ — نیازمند decompile؛ شاهد endpoint مستقل یافت نشد.

### ۱-۳) کپشن/transcript کانورسیشن (پخش async)
- شاهد (DEX): `com/clubhouse/conversations/viewer/ui/compose/TranscriptCaptionsKt$TranscriptCaptions$enableConvoUrlExtractionFF$2`، `TranscriptListKt$TranscriptList$segmentCaptionIndex$2`، `shadowCaptionIndex`، `ConversationSegmentCaptionStatus.kt`؛ (arsc): رشتههای UI `caption processing`، `caption unavailable`
- کاتالوگ فقط `/stt/transcript` را LOCAL (سرور خودمان) دارد؛ کپشن رسمی کلاینت غایب است.
- endpoint احتمالی: داده از همان segments کانورسیشن کاتالوگ (`add/delete_conversation_segment`) — UNVERIFIED.

### ۱-۴) Image Captioning on-device
- شاهد (DEX): `ON_DEVICE_IMAGE_CAPTIONING_CREATE/INFERENCE/RELEASE/MODEL_DOWNLOAD/CLOSE`، `OPTIONAL_MODULE_IMAGE_CAPTIONING_*`، `onDeviceImageCaptioningLoadLogEvent`، `image_captions`، `imageCaptioningOptionalModuleLogEvent`
- کاتالوگ: صفر match `caption`. ظاهراً optional module (احتمالاً Google Play Services) — UNVERIFIED؛ endpoint سروری شناسایی نشد.

### ۱-۵) Hallway Topics (تب موضوعی در هالوی)
- شاهد (DEX): `HALLWAY_TOPIC_TAB_SELECTED`، `HALLWAY_TOPIC_CARD`، `ENABLE_DISCOVERY_IN_HALLWAY_ANDROID`، `available_topics`، `source_topic_id`؛ (arsc): `HALLWAY_TOPIC_*`
- کاتالوگ topics را فقط به‌صورت فیلد `topic_ids[]` در create_channel وب دارد؛ فید موضوعی هالوی غایب است.
- endpoint احتمالی: `get_discovery_feed` با پارامتر topic — UNVERIFIED.

### ۱-۶) Featured Moments دیوار هاوس / هایلایتها
- شاهد (arsc): `social_club_wall_featured_moments`، `highlights_grid_open_moment`، `highlights_grid_open_moment_untitled`، `never_miss_a_moment`؛ (DEX): `CLIP_FEATURED_MOMENTS_VIEW_ALL_TAPPED`، `CLIP_FEATURED_MOMENTS_YOUR_CLIPS_VIEWED`، `CLIP_FEATURED_MOMENTS_FEATURING_YOU_VIEWED`، `FeaturedMomentRow.kt`، `RoomRecapCardData.StandoutMomentCard`
- کاتالوگ هایلایت/کلیپ را دارد ولی «featured moments» و «StandoutMomentCard» recap را ندارد.

### ۱-۷) موارد با لیبل که در کاتالوگ «هستند» (صفر شکاف — ذکر برای صراحت)
- Poll (شامل poll_history_screen)، hand raise، wave، replay، custom voice، social club wall/chat preview، archived chats، invite friend — همه endpointشان در کاتالوگ موجود است.

---

## ۲) وباپ clubhouse.com (منبع: /tmp/chweb/*.js)

### ۲-۱) مسیرهای router/UI که در کاتالوگ نیستند
| مسیر | شاهد | وضعیت |
|---|---|---|
| `/ch/convos` | رشتهٔ literal در باندل وب | غایب در کاتالوگ (کاتالوگ فقط `/host-hub` و `/karma` را دارد) |
| `/ch/convos/private` | رشتهٔ literal در باندل وب | غایب |
| `/ch/houses` | رشتهٔ literal در باندل وب | غایب |
| `/beta/pwa` و `/beta/pwa/app` | رشتهٔ literal + `static/beta.site.webmanifest` | غایب |

### ۲-۲) تنظیمات کاربر (preference keys) غایب
- شاهد: `CLOSED_CAPTIONING_PREFERENCE:"ch_closed_captioning_preference"`، `CONVO_AUTOPLAY:"ch_convo_autoplay"`، `ASYNC_CONVERSATION_PLAYBACK_RATE:"ch_convo_playback_rate"`، `DEEPLINK_APP_IFRAME:"ch_deeplink_app_iframe"`، `DRAG_TO_CANCEL_TOOLTIP_SEEN:"ch_convo_drag_to_cancel_tooltip"`، `WEB_XP:e=>\`web_xp_${e}\``
- یعنی: کپشن بستهٔ کانورسیشن، autoplay کانورسیشن، سرعت پخش async — هیچکدام در کاتالوگ نیستند.

### ۲-۳) endpointهای وب غایب (مقایسهٔ ۵۷ مسیر `/web_api/*` استخراجشده با متن کاتالوگ)
- `/web_api/get_replay_channel_chunk` (در کاتالوگ فقط فرم path-param `get_replay_channel_chunk/<id>/<chunk>` هست؛ فرم literal بدون سگمنت غایب است — جزئی)
- `/web_api/web_listener_leave` — کاتالوگ فقط join/active_ping وب-لیسنر را دارد؛ leave غایب است (شکاف واقعی).
- بقیهٔ ۵۵ مسیر در متن کاتالوگ موجودند.

### ۲-۴) شواهد ضعیف (فقط asset — بدون endpoint)
- `WALLET_ICON:"/static/img/icon_wallet.svg"`، `WOOHOO_ICON`, `SPARKLES_ICON`, `icon_coin` در باندل وب — نشانهٔ UI مونتایز/کیف پول در وب؛ لیبل/فلوی فعال یافت نشد → UNVERIFIED.

---

## ۳) کلابدک (منبع: /root/rea3/clubdeck/out/main.decoded.js + clubdeck_routes.txt)
مقایسهٔ ۲۶۱ روت کلابدک با متن کاتالوگ: **۹۴ روت غایب**. فراوانترینها به تفکیک قابلیت:

| قابلیت | روتها (verbatim از main.decoded.js) | شاهد UI در renderer |
|---|---|---|
| Topics (موضوعات کاربر/هاوس/اتاق) | `/add_user_topic`, `/remove_user_topic`, `/update_user_topic`, `/get_all_topics`, `/get_all_topics_annotated`, `/get_all_topics_by_category`, `/get_topic`, `/search_topics`, `/get_entities_for_topic`, `/get_users_for_topic`, `/get_clubs_for_topic`, `/add_club_topic`, `/remove_club_topic`, `/update_channel_topics` | `user_topics_content_wrapper`, `toggleUserTopicPicker`, `topic_picker`, `club_details_topics` |
| مکان / لوکیشن هاوس | `/autocomplete_location`, `/get_social_club_location`, `/add_social_club_location`, `/remove_social_club_location` | `static_map_url` |
| پینشد چتها | `/add_social_club_pinned_chat`, `/remove_social_club_pinned_chat` | — |
| اتاق تکرارشونده (recurring room) | `/join_social_club_recurring_room`, `/set_social_club_recurring_room`, `/remove_social_club_recurring_room` | `recurring_room_info`, `recurrenceType` |
| کانالهای گیم | `/get_create_game_channel_targets`, `/channel_advance_game` | `Advance game`, `Sorry, could not advance game.`, `display_channel_advance` |
| پرمالینک و اشتراک اتاق | `/create_permalink`, `/share_channel`, `/check_channel_link`, `/add_channel_link`, `/remove_channel_link` | `Room link copied to clipboard!` |
| نومینیشن کلاب (membership قدیمی club) | `/approve_club_nomination`, `/reject_club_nomination`, `/get_club_nominations`, `/can_create_club`, `/create_club`, `/delete_club`, `/add/remove_club_admin/leader/member` | `🎉 Nominated by:`, `View club nominations` |
| Message requests / DM gating | `/enable_message_requests`, `/disable_message_requests`, `/update_conversation_request_mode`, `/mark_dm_conversation_request_as_seen`, `/add_chat_member`, `/remove_chat_member`, `/search_chat_recipients`, `/get_chat_bar` | `message_requests_settings_checkbox`, `viewingChatRequests`, `new_dm_requests_count` |
| نوتیف actionable | `/get_actionable_notifications`, `/ignore_actionable_notification` | `actionable_notification_id` (در main.decoded.js) |
| سوال هاوس | `/get_social_club_question`, `/set_social_club_question` (get غایب؛ set در کاتالوگ هست؟ خیر — هر دو غایب در متن) | `onSaveQuestion` |
| Waitlist extras | `/get_num_social_club_waitlist_users`, `/get_social_club_ignored_waitlist`, `/ignore_social_club_waitlist_user` | — |
| invite secret link | `/can_generate_invite_secret_link` (کلید body) | `can_generate_invite_secret_link` |
| misc | `/make_channel_public`, `/make_channel_private`, `/make_channel_social`, `/rsvp_event`, `/create_event`, `/edit_event`, `/delete_event`, `/get_events`, `/get_events_for_user`, `/send_social_club_message_with_photo`, `/expand_social_club_message_emoji_reactions`, `/get_language_preferences`, `/update_language_preferences`, `/get_suggested_speakers_for_new_channel`, `/invite_to_existing_channel`, `/get_recent_channels_speakers`, `/get_users_and_contacts_to_invite`, `/get_social_club_users_and_contacts_for_invites`, `/join_social_club_lounge`, `/cancel_waves` | — |

قابلیتهای کلابدک که endpoint کلابهاوس ندارند (کلاینتمحور — الگو نه endpoint):
- **Wallet connect**: رشتهٔ `Your wallet has been succesfully connected`، `confirmWalletConnection` — کاتالوگ صفر match wallet. endpoint کلابهاوس شناسایی نشد.
- **Voice effects**: `openVoiceEffectsControls`, `Pig King voice effect.`, `Reverb effect...`, `Custom effect (youtube)`, `Export to audio effects` — کلاینتمحور روی Agora.
- **Live transcription با otter.ai**: `Use otter.ai for live room transcription`, `Open transcript`, `Close transcript`, `Are you sure you want to close this transcript?` — سرویس بیرونی؛ کاتالوگ فقط LOCAL `/stt/transcript` دارد.
- **Audience Insights**: `showChannelInsights`, `Audience Insights` — از endpoint کاتالوگ تغذیه میشود؛ لیبل غایب.

---

## ۴) جستجوی صریح موارد درخواستی — نتیجه
- **superfollow**: صفر match در DEX، arsc، وب و کلابدک → **در این آرتیفکتها وجود ندارد**.
- **countdown rooms**: فقط `countdown_stack` (یک رشتهٔ منفرد، بدون کنتکست) و countdown مربوط به RevenueCat paywall و LiveRoomPreviewViewModel — قابلیت مستقل «countdown room» تأیید نشد → UNVERIFIED/منفی.
- **wallet**: لیبل UI فقط در کلابدک + آیکون وب (بند ۲-۴ و ۳) — endpoint ندارد.
- **wallpaper / avatar decorations / badges تزئینی**: صفر match در هر سه آرتیفکت → وجود ندارد (badges عملکردی `get_user_badges` در کاتالوگ هست).
- **screen share**: صفر match (`screen_share`/`screencast`) در DEX/arsc/وب → وجود ندارد؛ فقط `GAME_STREAMING` و `AUDIO_SCENARIO_GAME_STREAMING` مربوط به Agora.
- **translation**: صفر match endpoint/لیبل؛ فقط `translate` عمومی HTML و `english_name` زبانها → وجود ندارد.
- **translation اتاق / captions زندهٔ رسمی**: پوشش با بند ۱-۳ (کپشن کانورسیشن) — نه ترجمه.

## خلاصهٔ شمارش
- شکافهای تأییدشده با شاهد: ۶ مورد اندروید (۱-۱ تا ۱-۶)، ۴ مسیر روت + ۳ تنظیم + ۱ endpoint وب، ۹۴ روت کلابدک در ~۱۲ قابلیت.
- صفر یافت: superfollow، wallpaper، avatar decoration، screen share، translation (رشتهای وجود ندارد).
- کل موارد UNVERIFIED مشخص شدهاند؛ هیچ endpoint حدسی درج نشده است.


---

---
# پیوست ز — ممیزی ارتقای دسترسی سرور خودمان


# گزارش ممیزی ارتقای دسترسی شنونده → اقدام مدیریتی (server.py تهران)

تاریخ: 2026-12-25 — هدف: پیدا کردن ایرادهایی که به یوزر شنونده اجازهٔ اعمال مدیریتی بدهد. ۴ حفره پیدا و همگی رفع شد.

## حفرهها (قبل از رفع)
1. **F1 بحرانی — جنگ:** `close` فقط به `body.is_mod` اعتماد میکرد؛ هر شنونده با curl و `is_mod:true` جنگ را میبست. همچنین `uid` کامل از بدنهٔ کلاینت میآمد (رأی تکراری با uid جعلی ممکن بود).
2. **F2 بحرانی — بازی:** `next/reveal/stop` همه فقط `body.is_mod` را چک میکردند.
3. **F3 — roomlink:** در کامنت خود سرور اذعان شده بود «مدیر بودن سمت کلاینت چک میشود» — هیچ شنوندهٔ واردشدهای میتوانست لینک معرفیِ هر اتاقی را بازنویسی/حذف کند.
4. **F4 — debate/log:** append بدون هیچ احراز هویت؛ uid/name کاملاً جعلپذیر، اسپم بیحد روی لاگ هر اتاق.

## رفعها (سرور، fail-closed)
- uid همهٔ اقدامهای بازی/جنگ حالا از **توکن معتبر** (`authed_uid`) میآید — بدنهٔ کلاینت نادیده گرفته میشود.
- مدیریت بازی/جنگ با **مالکیت سمت سرور**: `owner` در moment شروع ثبت میشود؛ فقط همان uid میتواند next/reveal/stop/close کند (`_owner_ok`).
- roomlink: بازنویسی/حذف فقط توسط نویسندهٔ اصلی (`uid` ذخیرهشده در roomlink.json).
- debate/log append: توکن اجباری + uid از توکن + ضداسپم (حداقل ۲ ثانیه بین نوبت هر کاربر).

## شاهد تست واقعی (بعد از رفع، POST روی 127.0.0.1:3211)
- close جنگ بدون توکن → «برای این اقدام باید وارد حساب شده باشی» ✅
- close جنگ با توکن معتبر + X-CH-UID جعلی 999999 → رد ✅
- stop بازی بدون توکن → رد ✅ | debate append بدون توکن → «ثبت نوبت فقط برای کاربر واردشده» ✅
- roomlink با uid جعلی → «برای گذاشتن لینک باید وارد حساب شده باشی» ✅
- سلامت GET state → success:true ✅ | py_compile + restart chweb-live → active ✅
- محدودیت صادقانه: تونل upstream الان 503 است؛ مسیرهای «با توکن معتبر» تا باز شدن تونل بهطور fail-closed رد میشوند (رفتار امن)، تست مثبت بعد از رفع تونل.

## غیرقابلرفت (توضیح ثابت)
- `end_channel` / `mute_other_speakers` / `mute_speaker` روی کلابهاوس: نقش‌ها سمت سرور کلابهاوس اعمال میشود؛ کلاینت ما فقط گیت UI دارد — شنونده با فراخوانی مستقیم هم از upstream رد میشود. این سرویس رسمی است نه ایراد.


---

---
# پیوست چ — گزارش پیادهسازی قابلیتها روی jacobradio.cv


فایل موجود نیست
