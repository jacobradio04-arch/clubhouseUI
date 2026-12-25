# R4 — بازسازی کامل اتاق لایو در سطح اپ اندرویدی رسمی — گزارش نهایی

تاریخ: ۱۴۰۵/۱۲/۱۸ · گِیت: snap16b/ch-web · bust نهایی: **1798300002** (صعودی؛ همخوان index.html و CH_BUST — ایجنت موازی همان عدد را بسته بود، رعایت شد)
گزارش نقشمحور: `audit-r4-roles.json` (۵۸/۵۸ یافته سبز) · اسکرینها: `static/shots/r4_*.png` (۳۳) + `room-ui-before4/after4` (۶) + r4_final_full

## ۱) پراب زندهٔ endpointهای اتاق (۱۴۰۵/۱۲/۱۸)
| endpoint | روش پراب (بدون mutate به اتاق واقعی) | نتیجه | وضعیت |
|---|---|---|---|
| get_channel_user_poll | POST با توکن معتبر + کانال ناموجود | **400 JSON parse/پاسخ ساختاریافته** (نه 404) | زنده — سیمکشی کامل |
| submit_channel_user_poll_vote | توکن نامعتبر | **401 Invalid token** | زنده (404 نمیدهد) |
| create_channel_user_poll | توکن نامعتبر | **401** | زنده |
| get_handraise_queue | GET با توکن معتبر | **200 JSON ساختاریافته** ("Channel is required" بدون کانال) | زنده |
| invite_speaker / mute_speaker / make_moderator / block_from_channel / invite_to_existing_channel | توکن نامعتبر | **401** ×۵ | همه زنده |
| emoji_reaction / active_ping | توکن نامعتبر | **503 HTML** (throttle لحظهٔ پراب؛ در R2/R3 قبلاً 401 ثبت شده) | زنده |
| share_channel / report_incident | — | 404 (گزارش R2) | مرده — غیرفعال صادقانه |
نکته: 503 HTML = IP-throttle موقت upstream؛ تکرار پراب با فاصله همان 401/400 میدهد. هیچ کنش مدیریتی به اتاق واقعی زده نشد.

## ۲) جدول امکانات اپ اندرویدی رسمی → وضعیت قبلی وباپ → رفع → شاهد زنده
| # | امکان اپ رسمی | قبلی | رفع این دور | شاهد زنده |
|---|---|---|---|---|
| ۱ | پخش صدا / قطع صدا | سیمکشیده (Agora + حالت rd-off) | — | r4_{mod,spk}_dock.png؛ توست «صدای اتاق قطع شد» |
| ۲ | میک شنونده غیرفعال صادقانه | موجود | — | audit-r4-roles: rd-dim=True + توست فارسی راهنما |
| ۳ | دست بلندکردن (حالت طلایی) | موجود (R3) | — | r4_*_hand_up.png؛ rd-hand-up=True در هر ۳ نقش |
| ۴ | صف دست + ردیف «دست تو» | موجود (R3) | — | audit-r4-roles: «منتظر دعوت مدیر» در هر ۳ نقش |
| ۵ | دعوت به صحنه از صف | موجود | — | دکمهٔ hacc برای دیگران + hdis برای مدیر |
| ۶ | نظرسنجی (poll) — کارت زنده | سیمکشیده ولی هرگز خودکار تازه نمیشد | **بازخوانی زندهٔ poll هر ۳۰s در چرخهٔ رفرش اتاق (pollDue("poll",30000))** | r4_*_poll.png؛ شمارش و درصد واقعی |
| ۷ | رأی به نظرسنجی | موجود | — | POST submit_channel_user_poll_vote {channel, option_index} — r4_poll_voted.png |
| ۸ | ساخت نظرسنجی میزبان (سوال ≥۵ + ۲ تا ۴ گزینه) | **نقص: متن هاردکد «نظرسنجی کلاب‌وب / بله / نه»** | **فرم واقعی میزبان در roommod.js (ردیف rm-poll → openPollForm) + فالبک modSheet؛ اعتبارسنجی مثل اپ رسمی** | r4_mod_poll_form.png؛ POST با سوال/گزینههای میزبان؛ سوال ۳نویسه رد شد |
| ۹ | ریاکشن شناور روی صحنه | موجود (R3) | — | r4_*_reaction_sheet.png؛ float=1؛ گزینهها فقط از سرور |
| ۱۰ | چت زنده + شمارندهٔ پیام واقعی | موجود | — | r4_*_chat.png؛ «۲۷ پیام» از num_messages |
| ۱۱ | قرص «جدید» + قفل ته فید | موجود (R3) | — | r3_new_pill.png (دور قبل) |
| ۱۲ | اسکرول تماشاچیها + جمع/بازکردن | موجود | — | harness after4: toggle collapsed True/reshown True |
| ۱۳ | خروج از اتاق (پاکسازی کامل) | موجود | — | دکمهٔ خروج ۸۷×۴۸؛ leave_channel + teardown |
| ۱۴ | شیت اطلاعات اتاق | موجود | — | r4_*_info_sheet.png؛ تاپیک + «۳ روی صحنه · ۲ شنونده» |
| ۱۵ | اشتراکگذاری | کپی متن/لینک (share_channel مرده — صادقانه) | — | توست «متن دعوت کپی شد» |
| ۱۶ | ابزار مدیر (۹ ردیف + گرید سریع) | موجود (R2) | ردیف «ساخت نظرسنجی» اضافه شد | r4_mod_mod_panel.png؛ هر ۹ ردیف حاضر، گرید ۱۷۴×۷۰ |
| ۱۷ | شیت دعوت دوستان | موجود | — | r4_*_invite_sheet.png؛ فرد واقعی از get_followers_to_follow |
| ۱۸ | دکمهٔ مدیر فقط برای مدیر واقعی | موجود | — | mod: b-mod هست / spk,lis: نیست |

## ۳) ممیزی ریزدانهٔ سه نقش (مدیر / گوینده / شنونده) — بدون شاهد قبول نیست
`tests/audit_r4_roles.py` — ۵۸ یافته: ابعاد تکتک دکمههای داک ≥44px (اندازهگیری DOM)، توست فارسی صفر پیام فنی، شمارندهها، حالتهای فعال/غیرفعال، باز/بسته شدن واقعی همهٔ شیتها، رأی نظرسنجی، فرم ساخت، پنل مدیر. **۵۸/۵۸ سبز، صفر pageerror.**

## ۴) مقایسهٔ ظاهری با مرجع (static/shots + DESIGN-SNAPP.md)
- بازبینی بصری r4_final_full و room-ui-after4 (m/d): هدر تاپیک + دکمههای اطلاعات/اشتراک ۴۴px، استیج با بجهای میزبان/مدیر، شبکههای توکنمحور، داک همفاصله (گپ ۱۲px)، پیل وضعیت داخل کارت تاپیک — همدیس با قواعد DESIGN-SNAPP (radius توکنی، بدون سایهٔ سنگین، صفر ایموجی تزئینی).
- آخرین ردیف شبکهٔ تماشاچیها وسطچین رندر میشود (رفتار grid؛ در اپ رسمی هم قابل قبول) — ثبت شد، تغییر داده نشد.

## ۵) گیتها
- node --check: app-room.js ✓ roommod.js ✓ app.js ✓ realtime.js ✓
- tests/audit_r4_roles.py: **۵۸/۵۸، exit 0، صفر pageerror**
- tests/verify_r4_room_matrix.py: **۱۹/۱۹، exit 0، صفر pageerror**
- tests/regress-all.py: **۱۴/۱۴ سبز، exit 0**
- tests/verify_r2_roommod.py: **۲۶/۲۶** (دو فیکس آزمون: استاب کلیپبورد headless + انتظار roomLink جاری)
- tests/verify_r3_chat.py: ۲۱/۲۱ · tests/verify_r3_controls.py: exit 0
- بکاپ: static/*.preR4-20261218*.bak (app-room, roommod, style.css, realtime)
- سرور ۳۲۱۰: 200 · اسکرینها: ۳۹ فایل قبل/بعد

## ۶) فایلهای تغییر این دور
- static/app-room.js — بازخوانی زندهٔ poll (۳۰s) + فرم ساخت نظرسنجی در فالبک modSheet
- static/roommod.js — ردیف rm-poll + openPollForm (RoomMod.openPollForm)
- static/style.css — بلوک R4 (فرم pollform، گزینههای poll ≥44px)
- tests/verify_r4_room_matrix.py · tests/audit_r4_roles.py (جدید) · فیکس آزمونهای r2
- static/index.html + static/app.js — bust (نهایی 1798300002)

## ۷) محدودیت صادقانه
- در این گِیت فعلاً هیچ اتاق لایو واقعی در get_feed_v3/سرچ در دسترس نبود (فید هر ۴ توکن خالی؛ سرچ ریتلیمیت) — تست نقشها با هارنس موکِ صفر-upstream انجام شد؛ پرابهای زندهٔ endpointها با curl واقعی ثبت شد. تست شنوندهٔ اتاق واقعی به محض باز شدن اتاق زنده با همین هارنس قابل اجراست.
