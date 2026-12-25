/* پرچمهای قابلیتهای وباپ پرشین کلاب — window.__pc_flags
   هر قابلیت گیت میشود: اگر فلگ خاموش باشد، دکمه/تب/درخواست مربوطه ساخته نمیشود.
   این فایل باید قبل از app.js در index.html بارگذاری شود. بعد از هر تغییر، ?v= در index.html bump شود. */
window.__pc_flags = {
  /* دورزدن احراز هویت API — خط قرمز قانونی: هیچ مسیر دورزدن احراز/OTP پیاده نمیشود؛ فلگ فقط برای سازگاری آینده */
  enableAuthApiBypass: false,
  /* دورزدن مجوز میکروفون مرورگر — پیشفرض خاموش؛ دورزدن مجوز مرورگر ممکن نیست و پیاده نمیشود */
  enableMicPermissionBypass: false,
  /* تب GIF در شیت واکنش اتاق: جستجو از Giphy و ارسال gif_reaction با شناسهٔ رسانه */
  enableGifReactions: true,
  /* نمایش واکنشهای فعلی اتاق از get_channel_reactions (GET) در نوار واکنش */
  enableChannelReactions: true,
  /* پرسشهای گفتگوی هوشمند (AI) در اتاق — فاز بعدی؛ فعلاً فقط فلگ، قابلیتی پشت آن نیست */
  enableAIChatQuestions: false,
  /* ورود مهمان بدون حساب — فاز بعدی؛ فعلاً فقط فلگ، قابلیتی پشت آن نیست */
  enableGuestJoin: false,
  /* فالبک آگورا: اگر پاسخ join_channel شناسهٔ اپ (appid) نداد، از AppID شناختهشدهٔ وب استفاده میشود */
  enableAgoraFallback: true,
  /* ابزارهای میزبان: پایان دادن به اتاق و میوت بقیهٔ گویندهها در پنل مدیر */
  enableHostHub: false,
  /* کپشن/زیرنویس گفتگو (معادل ch_closed_captioning_preference اندروید) — پیشفرض روشن؛ ذخیرهٔ محلی st_caption؛ sync سمت سرور UNVERIFIED */
  enableClosedCaptions: true,
  /* بکچنل (چت مستقل fragment_backchannel_chat اندروید) — فقط فلگ؛ endpoint سروری شناسایی نشده UNVERIFIED */
  enableBackchannel: false,
  /* تب موضوعی هالوی (HALLWAY_TOPIC_CARD/TAB اندروید) — فقط فلگ؛ UNVERIFIED */
  enableHallwayTopics: false,
  /* تنظیمات کانورسیشن (ch_convo_autoplay / ch_convo_playback_rate) — فقط فلگ؛ UNVERIFIED */
  enableConvoSettings: false
};
