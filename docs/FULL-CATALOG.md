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
