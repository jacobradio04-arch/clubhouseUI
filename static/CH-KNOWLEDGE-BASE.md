# دانشنامهٔ فنی JACOBRADIO — کلابهاوس، آگورا، APIها (نسخهٔ ۲ — کامل)

آخرین بروزرسانی: ۱۴۰۵/۱۰/۰۲ — گردآوری از REA (دیکامپ APK 26.12.08 build 1039613) + تستهای زندهٔ وب‌اپ
این سند مرجع رسمی تیم JACOBRADIO است. هر قرارداد اینجا با تست واقعی تأیید شده مگر اینکه «احتمالی» قید شده باشد.

---

## ۱) معماری کلی پروژه
- کاربر → Cloudflare → nginx تهران (188.213.198.222) → chweb-live.service (server.py، پورت 3211)
- upstream آگورا/کلابهاوس از تونل SSH remote-forward از سرور 43.163.1.94 به http://127.0.0.1:3212/api/
- مسیر واقعی فایلهای استاتیک: /root/ch-web-live/static/ (نه /var/www/chweb!) — از server.py:17 استخراج میشود (STATIC=dirname(server.py)/static)
- کش CF: تغییر app.js با bump نسخه در index.html (?v=N) — فعلاً v205
- وب‌اپ: app.js (اصلی)، app-room.js (اتاق)، app-profile.js (هاوس/پروفایل)، AgoraRTC_N-4.20.0.js (لوکال؛ download.agora.io برای ایران تحریمی است)

## ۲) احراز (اثباتشده)
- لاگین رمزی: POST /api/complete_password_auth
  - body باید شامل کلید camelCase باشد: {password, phone_number+phoneNumber (هر دو), ...}
  - فیلدهای Request کامل APK: password, phoneNumber, safetyNetNonce, safetyNetResponse, integrityNonce, integrityResponse, rcToken, deepLinkUrl, contactPermissionStatus, notificationPermissionStatus, microphonePermissionStatus
  - DeviceId تصادفی per-تلاش → 400 (پیام «Login failed, please try again later» از سرور CH میآید، در APK نیست — الگوی anti-abuse/lockout)
  - اثبات: curl از رله بدون DeviceId → 200 success:true + auth_token؛ POST /api/me → 200
- لاگین SMS: start_phone_number_auth {phoneNumber, forceSms} → complete_phone_number_auth؛ resend_phone_number_auth
- خط قرمز قانونی: هیچ دورزدن احراز/OTP — فقط مسیرهای رسمی
- هدرهای مشترک همهٔ درخواستها: X-CH-Token, X-CH-UID, X-CH-DeviceId

## ۳) قراردادهای endpoint — اثباتشدهٔ زنده (تاریخ ۱۴۰۵/۱۰/۰۲)
### GET-محور (POST جواب نمیدهد!)
- get_channel_messages?channel=X  → POST = 400 «Channel is required.»
- get_replays?page=1&page_size=200&social_club_id=<ID>&full=true[&next_cursor=...] → فقط GET؛ بدون social_club_id = 400 «Social club id is required.»
- نمونه واقعی: هاوس Radio Jacob (5337802944492314526) → ۴۲۱ ریپلی در ۳ صفحه، مجموع ~۱۷۸۰ ساعت، هر آیتم: r.ch.channel/topic/url، r.duration_ms، r.time_created، r.ch.creator_user_profile_id

### متدهای اتاق — قرارداد دقیق (از smali)
- set_channel_title {channel, title}
- set_channel_banner {channel, banner_text} ← کلید snake! bannerText → «Banner text is required.»؛ الان گیت «Feature flag is not enabled»
- create_channel_user_poll {channel, title, options:[رشتهٔ ساده — هر گزینه ≥۵ کاراکتر], overrideExistingPoll, source} — options آبجکت نباشد («Not a valid string.»)
- submit_channel_user_poll_vote / get_channel_user_poll / remove_channel_user_poll / update_poll_visibility
- send_channel_message {channel, message} / like_channel_message {channel, message_id} / unlike / delete / get_channel_message_likes
- invite_speaker {channel, user_id} / uninvite_speaker / reject_speaker_invite / become_speaker
- mute_speaker {channel, ...} / mute_other_speakers {channel, source}
- make_moderator / block_from_channel / end_channel {channel, source}
- enable/disable_channel_messages / set_chat_permission {channel, permission:enum}
- set_web_listening_enabled {channel, enabled}
- add_channel_link {channel, link, isSuggested} / remove_channel_link — پین لینک
- get_handraise_queue / dismiss_handraise_request {channel, ...} / update_handraise_queue_setting
- audience_reply {channel, raiseHands, unraiseHands}
- send_channel_reaction {channel, reactionId, targetUserId, isAudioReaction, source} / ChannelGifReaction {channel, mediaId}
- create_clip {channel, offsetMs} / disable_channel_clips
- get_room_recap {channel} / get_end_of_room_card {} / get_cue_card_recommendations
- update_channel_user_status {channel, isOnCall}
- preview_join_channel / surfer_join_channel / active_ping {channel, ...}
- join_channel {channel} → پاسخ شامل token (توکن آگورا ۱۷۱ حرف) و pubnub grant
- get_channel {channel} → بدون توکن آگورا؛ برای وجود/وضعیت اتاق
- create_channel {isPrivate, topic, chatEnabled, chatPermission, isReplayEnabled, isWebListeningEnabled, bannerText, link, handraiseQueueSetting, isAutomodEnabled, areHighlightsEnabled, socialClubId, socialClubEventId, channelPrivacy, source, chatId, hideReplayFromProfile} — همهٔ تنظیمات در لحظهٔ ساخت
- check_channel_link {link} → فقط {success:true}؛ کانال واقعی باید از HTML clubhouse.com با regex بیرون کشیده شود (/room/<ch> و channel:"<ch>")

### ریپلی
- join/leave_replay_channel {channel, finalPlaybackOffsetMs} / active_ping replay {channel, currentPlaybackOffsetMs}
- save/unsave_replay، delete_replay، hide_replay{channel, clubId, userId, socialClubId}، hide_replay_from_profile {channel, hide}، update_replay_visibility {channelHash, isVisible}، download_replay_audio، get_replay_chunk، get_channel_replayers، get_saved_replays، get_profile_replay_feed {user_id, page} (POST کار میکند)

### سوشال
- follow {user_id} / unfollow / accept_follow / follow_multiple / remove_follower
- send_wave {to_user_profile_id, wave_id:'👋', source:19} ← قرارداد دقیق؛ user_id/toUserId کار نمیکند
- get_received_waves / get_initiated_waves / accept_wave
- block/unblock، get_blocked_users

### DM
- get_dm_conversation_requests → {conversations:[...]}
- accept_dm_conversation_request {conversation_id}
- add_conversation_segment {conversation_id, segment_batch_id:uuid, client_segment_id:uuid, duration:500, segment_batch_index:0, user_text}
- create_conversation {source:14, user_ids:[Number], is_private:true}
- get_conversations / get_conversation / get_conversation_summary / mark_conversation_as_read / hide_conversation / send_conversation_emoji_reaction
- update_conversation_request_mode / disable-private conversations

### هاوس
- get_social_club {social_club_id} (یا social_club_slug) → num_members, num_live_channels, is_membership_open, permanent_conversation_id, recent_members, recent_activity_summary, pubnub_channel_name
- get_user_social_clubs {user_id} / get_social_club_members / get_social_club_event_* / join_social_club...

### پروفایل/پیشنهاد
- get_profile {user_id} → شامل follow_status=following|…, follows_me, num_followers/num_following
- me / get_settings / get_account_settings / update_name, update_bio, update_username, update_displayname, update_photo, update_email, add_email, verify_email, add_link, edit_link, remove_link
- search {query, limit_to_object_types?} / search_users / clear_recent_searches
- get_discovery_feed / get_feed_v3 {next_cursor, insert_fresh_content, topic_key} / expand_activities
- suggested follows: get_suggested_follows_all/_friends_only/_similar / ignore_suggested_follow
- get_contacts/resync_contacts/submit_contacts_for_verification/check_contact_verification
- get_user_badges / get_karma_details / get_profiles_who_viewed_you / get_user_photo_history / set_anonymous_status / set_profile_photo / remove_photo
- disable/enable_follower_requests، check/get age verification (start_age_verification, check_age_verification_status، add_age)، nsfw status

### مونتایز (تست نشده — قرارداد احتمالی)
- earnings_dashboard، earnings_transaction_history، start_stripe_connect_session، get_user_paid_features_configuration، update_paid_feature_eligibility، refresh_purchases، get_paid_reactions_in_channel، send_paid_reaction_thanks

### ایمنی
- get_reportable_channels، create_incident، get_incident_categories، automod_undo_action، update_channel_automod_setting، get_moderator_action_history، update_channel_highlights_setting، update_user_highlights_setting

### احراز تکمیلی
- lost_access: start_lost_access/start_lost_password_access، verify_lost_password_email_code، lost_access_create_new_password، lost_access_confirm_new_password، lost_access_resend_email_code
- تغییر شماره: start_change_phone_number/verify_change_phone_code/resend_change_phone_code
- create_password، logout، deactivate_account، suggest_username، list/clear_finish_setup_action، complete_onboarding_step، onboarding email/photo verification، verify_change_phone_code

## ۴) آگورا (Web SDK 4.20.0) — آموختههای واقعی
- App ID: در کد (938de3e8...)، توکن RTC از پاسخ join_channel گرفته میشود (~۱۷۱ حرف)
- createClient {mode:'live', codec:'vp8'}؛ نقش host برای گوینده، audience برای شنونده
- **قانون طلایی صدا:** فقط یک کلاینت با یک uid — دو کلاینت با uid یکسان = kick متقابل و flapping («poor connection» سمت مقابل). publish باید از S.agora واحد وب‌اپ باشد.
- پخش صدا بدون میک (مرورگر بدون میک): AudioContext → oscillator/audio element → MediaStreamDestination → AgoraRTC.createCustomAudioTrack({mediaStreamTrack}) → publish — تست شد و طرف مقابل شنید
- ولوم: gain در WebAudio تا ~3x خوب شنیده میشود
- اندازهگیری صدای دریافتی: remoteUser.audioTrack.getVolumeLevel() — نیاز به AudioContext resumed (کلیک واقعی کاربر یا AgoraRTC.resumeAudioContext())
- autoplay policy: play() و ctx.resume() بدون کلیک fail میشوند؛ کلیک واقعی (CDP Input هم جواب میداد) unlock میکند
- getRTCStats: RecvBytes/Duration؛ userStats: receiveBitrate/receiveBytes — برای تشخیص «دیتا میآید ولی بیصدا»
- window.__ARTC__ = SDK global؛ AgoraRTC.setParameter('SHOW_GLOBAL_CLIENT_LIST', true) قبل از createClient لازم است تا __CLIENT_LIST__ پر شود؛ setParameter بعد از ساخت کلاینت روی کلاینت قبلی اثر ندارد
- AgoraRTC.checkAudioTrackIsActive فقط با RemoteAudioTrack خود SDK کار میکند، نه MediaStreamTrack خام (INVALID_TRACK)
- echo cancellation داخلی SDK خودش RTCPeerConnection موازی میسازد (کلاس wU)

## ۵) PubNub / realtime
- grant PAM از پاسخ join_channel (pubnub_token/pubnub_auth_key/pam_auth_key) — توکن اپ نباید به‌عنوان authKey فرستاده شود (PNAccessDenied)
- Realtime.leaveRoom هنگام خروج؛ ROOMKEEP نگهدارندهٔ join — فقط یک join همزمان (single-flight) وگرنه flapping

## ۶) نکات زیرساخت/عملیاتی
- server.py: do_GET برای بعضی endpointها (get_channel_messages، get_replays) باید GET پاس کند — جدول GET_ONLY در app.js
- endpoint موقت /diag-upload (با X-Diag-Token) برای آپلود اسکرین‌شات — پس از مصرف باید حذف شود
- آپلود به سرویسهای خارجی (catbox/tmpfiles/…) از دیتاسنتر بلاک است — فقط زیرساخت خودمان
- localStorage در دامنه clubhouse.com بسته است (Access denied) — همهٔ تستها باید از jacobradio.cv شلیک شوند
- حل لینک دعوت: /i/<slug>/<id> و /i/room/<code> → کانال واقعی از HTML با regex (بدون __NEXT_DATA__)
- جفت بودن محیطها: browser_exec و terminal دو فایلسیستم جدا دارند — انتقال با base64

## ۷) وضعیت قابلیتها (گپ وب‌اپ نسبت به APK 26.12.08)
داریم: کامنت/لایک/تیتر/نظرسنجی(ساخت+رأی)/دعوت/حذف گوینده/میوت تک/مدیر/بلاک/چت on-off/دست بالا/ویو/DM کامل/ریپلی خاموش/خروج
نداریم (فازبندی): end_channel، mute_other_speakers، پین لینک (add_channel_link)، web listening، chat permission، کلیپ، واکنش اتاق/GIF/paid، room recap/end-of-room card، cue card، ریپلی کامل (join_replay_channel و مدیریت)، مونتایز کامل (earnings/stripe/paid reactions)، badges/karma/who-viewed-you/photo history/anonymous status/وریفای سن و عکس/follower requests، incidents/reports
بلاک سمت CH: set_channel_banner (feature flag)

## ۸) اکانتها و تست
- اکانت تستی ۱ (هند +91 8964***90، uid 1905996765) — فعال برای تست
- اکانت تستی ۲ — DO NOT USE تا فرمان کارفرما
- اکانت واقعی کارفرما (+98…1754): لاگین UI هنوز «Login failed, please try again later» — در دست بررسی
- هاوس کارفرما: Radio Jacob📻رادیو جیکوب (id 5337802944492314526، ۱۲,۴۲۰ عضو، ۳ اتاق لایو، ۴۲۱ ریپلی)

## ۹) پاسخهای ChatGPT — بازبینی گپها
- تأیید درست بود: camelCase phoneNumber، تک‌کلاینت آگورا، REA قبل از کد، فازبندی
- جاهایی که ChatGPT چیزی نگفته بود و بعداً یافت شد: get_replays/get_channel_messages فقط GET؛ حداقل ۵ کاراکتر گزینهٔ نظرسنجی؛ قرارداد دقیق send_wave؛ banner_text snake_case؛ flapping دو کلاینت با uid مشترک؛ LOCK مسیر استاتیک واقعی /root/ch-web-live/static
- درس: هر پاسخ ChatGPT باید با یک تست واقعی سبز/قرمز شود قبل از کد.

## ۱۰) کامیتها تا امروز
bb639dd (camelCase phoneNumber، v203) → e4bd821 (DeviceId ثابت، v204) → 6a3f12e (مسیر استاتیک درست، v205) — ریپو: github.com/jacobradio04-arch/chweb-backup (پرایوت)

## ۱۱) قابلیتهای کشفشدهٔ دور آخر (audit-GAPS 2026-12-25) — پیادهسازی features-20261226

### قابلیتها (شاهد از APK/باندل وب — جزئیات در docs/audit-GAPS.md ریپو clubhouseUI)
- **Magical Room** — ماژول اندروید com/clubhouse/channels/ui/magicalroom/*: چت، transcript قبلی، اکشنبار ناشناس، CTA دعوت. endpoint سروری: شناسایی نشده — UNVERIFIED.
- **Backchannel** — UI مستقل اندروید (fragment_backchannel_chat/members). endpoint سروری: شناسایی نشده — UNVERIFIED. (enum source: 24)
- **کپشن کانورسیشن** — TranscriptCaptionsKt اندروید؛ معادل وب: کلید تنظیمات ch_closed_captioning_preference. **پیادهسازی شد**: سوییچ «زیرنویس گفتگو (کپشن)» در تنظیمات وباپ (app-profile.js) با ذخیرهٔ محلی st_caption؛ sync با کلید رسمی روی سرور UNVERIFIED — پس از پراب سبز باید api("update_...") اضافه شود.
- **Hallway Topics** — HALLWAY_TOPIC_CARD/TAB اندروید؛ UNVERIFIED، فقط فلگ.
- **Featured Moments** — دیوار هاوس (EdgeStory)؛ UNVERIFIED، پیادهسازی نشد.
- **۴ مسیر router وب**: /ch/convos، /ch/convos/private، /ch/houses، /beta/pwa — رشتههای literal باندل وب؛ behavior UNVERIFIED.
- **تنظیمات کاربر**: ch_closed_captioning_preference، ch_convo_autoplay، ch_convo_playback_rate — کلیدهای رسمی کلاینت؛ endpoint خواندن/نوشتن سمت سرور UNVERIFIED.

### endpoint
- `/web_api/web_listener_leave` — POST {session_id, staff_token?} (بدون احراز کاربر؛ از باندل وب WEB_LISTENER_LEAVE). پیادهسازی: تابع webListenerLeave در app-room.js، گیت فلگ enableGuestJoin + وجود S.webListenerSessionId؛ چون join مهمان وب هنوز پیاده نشده، عملاً بیاثر تا فاز guest join — UNVERIFIED روی تونل (پس از باز شدن تونل تست زنده لازم است).

### فلگهای pc-flags.js (پیشفرض)
enableClosedCaptions=true (کپشن روشن)، enableBackchannel=false، enableHallwayTopics=false، enableConvoSettings=false.
Bump کش: pc-flags.js?v=2، app.js?v=218، CH_BUST=187.

### شمارش پوشش کاتالوگ (FULL-CATALOG بخش ۶)
endpointهای تازهپوششدادهشده: ۱ (web_listener_leave — فلگگیت) + ۳ کلید تنظیمات کاربر بهعنوان preference-key (sync UNVERIFIED). کل endpointهای شناساییشده در کاتالوگ: ۵۳۴؛ پوشش ما بعد این دور: ۱۳۹ داریم (۱۳۸ + web_listener_leave).
