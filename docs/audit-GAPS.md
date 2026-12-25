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
