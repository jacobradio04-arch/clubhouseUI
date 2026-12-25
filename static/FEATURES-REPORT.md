# گزارش پیادهسازی قابلیتهای کشفشده — وباپ jacobradio.cv (پرشین کلاب)

تاریخ: ۲۵ آذر/دی ۱۴۰۵ (2026-12-25) · تگ بکاپ: bak-pcflags-20261225-133612

## ۱) فایل جدید static/pc-flags.js
آبجکت `window.__pc_flags` با ۸ فلگ کشفشده (نامهای اصلی، توضیح فارسی، هر یک گیت قابلیت مربوطه):

| فلگ | پیشفرض | قابلیت گیتشده |
|---|---|---|
| enableAuthApiBypass | false | — خط قرمز قانونی: هیچ دورزدن احراز/OTP پیاده نشده؛ فلگ فقط برای سازگاری آینده و همیشه باید خاموش بماند |
| enableMicPermissionBypass | false | — دورزدن مجوز میک مرورگر ممکن نیست؛ هیچ مسیری پشت این فلگ نیست |
| enableGifReactions | true | تب «جستجوی GIF» در roomReactionSheet |
| enableChannelReactions | true | دریافت و نمایش واکنشهای فعلی اتاق از get_channel_reactions |
| enableAIChatQuestions | false | فاز بعدی — فعلاً فقط فلگ، قابلیتی پشت آن نیست |
| enableGuestJoin | false | فاز بعدی — فعلاً فقط فلگ، قابلیتی پشت آن نیست |
| enableAgoraFallback | true | فالبک AppID آگورا وقتی پاسخ join_channel شناسهٔ اپ نداد |
| enableHostHub | false | ابزارهای میزبان در پنل مدیر: پایان دادن به اتاق + میوت بقیهٔ گویندهها |

بارگذاری: `<script src="/pc-flags.js?v=1" defer>` در index.html **قبل از app.js**؛ کش index.html به v=217 و CH_BUST داخل app.js به 186 bump شد.

## ۲) app-room.js
- **end_channel**: در modSheet (فالبک پنل مدیر) گزینهٔ «پایان دادن به اتاق» — `api("end_channel", {channel, source:"web"})`؛ پس از موفقیت، همان جریان پاکسازی refreshRoomInner (توقف تایمرها، leave آگورا، roomKeeperDisarm، پاک ch_room) و سپس roomEndedScreen. گیت: S.isRoomMod + enableHostHub.
- **mute_other_speakers**: گزینهٔ «میوت کردن بقیهٔ گویندهها» — `api("mute_other_speakers", {channel, source:"web"})`. گیت: S.isRoomMod + enableHostHub.
- **get_channel_reactions**: در loadReactions بعد از wiring ایموجیها، GET `get_channel_reactions` (به GET_ONLY اضافه شد در app.js تا بدنه به querystring تبدیل شود)؛ آیتمها به S._lastRx + spawnUserReaction برای نمایش شناور. گیت: enableChannelReactions. نکته: قرارداد فیلدهای پاسخ (reactions / user_id / emoji) از مستندات KB حدس زده شد و به هر نام شناختهشدهای fallback دارد؛ upstream الان زنده نیست (۵۰۳ از تونل) پس UNVERIFIED.
- **تب GIF در roomReactionSheet**: جستجو از `https://api.giphy.com/v1/gifs/search` (کلید SRLj4jEX3SL4TDpxmVyGKBR96NjFv4Nx، limit=12، rating=g)، نمایش ۱۲ thumbnail و ارسال `api("gif_reaction", {channel, media_id: <giphy id>, source:"web"})` — قرارداد مرجع KB: ChannelGifReaction {channel, mediaId}. نام دقیق endpoint و کلید بدنه (media_id در برابر mediaId) بدون پراب زنده تأیید نمیشود؛ اگر سرور «Invalid» داد فقط پیام صادقانه نشان داده میشود. گیت: enableGifReactions.
- **فالبک آگورا**: تابع `pcAgoraAppId(joinResp)` — اولویت با appid پاسخ join_channel (app_id / appid / agora_app_id)؛ اگر پاسخ شناسه نداشت و فلگ enableAgoraFallback روشن بود از AppID شناختهشدهٔ وب (938de3e8…) استفاده میشود؛ فلگ خاموش = بدون AppID سرور وارد آگورا نمیشود (diag فارسی + توقف امن). سه فراخوانی هاردکد قبلی به این helper وصل شد و پاسخ join_channel در S._lastJoinResp ذخیره میشود (roomScreen + حلقهٔ rejoin).

## ۳) app.js
- `"get_channel_reactions"` به مجموعهٔ GET_ONLY اضافه شد (GET-محور، POST جواب نمیدهد).
- CH_BUST 185→186 برای باطل شدن کش app-room.js.

## ۴) گیت فلگها
همهٔ قابلیتهای جدید با `pcFlag(name)` گیت شدهاند: فلگ خاموش = دکمه/تب ساخته نمیشود و درخواستی زده نمیشود. فلگهای بدون قابلیت (AuthApiBypass/MicPermissionBypass/AIChatQuestions/GuestJoin) صرفاً در آبجکت فلگها با پیشفرض خاموش تعریف شدهاند.

## ۵) تستها
- `node --check` روی app.js / app-room.js / pc-flags.js: هر سه OK (لوکال و روی سرور).
- GET استاتیکها با `Host: jacobradio.cv` روی 127.0.0.1: pc-flags.js / app.js / app-room.js / index.html / style.css همگی 200.
- تست زندهٔ upstream (end_channel / gif_reaction / get_channel_reactions) ممکن نبود — upstream از 127.0.0.1:3212 تونل است و ۵۰۳ میدهد؛ بعد از باز شدن تونل باید پراب شود (بخش UNVERIFIED).

## ۶) کامیتها
- ریپو jacobradio04-arch/clubhouseUI: کامیت فایلهای static تغییریافته + این گزارش (پیام فارسی).
- ریپو jacobradio04-arch/clubhouse.cv (تازهساخت): README.md فارسی، FEATURES.md (همین گزارش)، docs/CLUBHOUSE-KEYS-ENDPOINTS-MASTER.md، docs/DEEP-RN.md، docs/DEEP-WEB.md.
- کلید Giphy: طبق دستور صریح کارفرما در کد سمت کلاینت قرار گرفت (کلید عمومی Giphy برای درخواست از مرورگر است و Secret حساب نیست)؛ هیچ توکن اپ/گیتهاب در کد یا کامیتها درج نشده است. اگر مالک بخواهد، کلید به پروکسی خودمان منتقل میشود.

## ۷) انحرافات / فرضیات
- فایلهای مرجع `/root/clubhouse-KEYS-ENDPOINTS-MASTER.md` و `/root/clubhouse-DEEP-RN.md` و `/root/clubhouse-DEEP-WEB.md` روی سرور وجود نداشتند؛ بهجای مستر از `/root/ch-web-live/static/CH-KNOWLEDGE-BASE.md` استفاده شد و در docs با همین نام ذخیره شد.
- ابزارهای مدیر (end_channel / mute_other_speakers) پشت فلگ enableHostHub گیت شدند چون فلگ اختصاصی در فهرست نبود — در صورت تمایل فلگ جدا اضافه میشود.
- auth bypass طبق خط قرمز KB پیاده نشد.
