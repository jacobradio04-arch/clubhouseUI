# R5 — فیکسهای اتاق لایو + گیت نقش عمیق — گزارش نهایی فیبل

گیت: snap16b/ch-web · فایلهای تغییرکرده (مالکیت فیبل): `static/app-room.js`، `static/roommod.js`، `static/style.css` + bust `?v=1798300040` (index.html style.css + CH_BUST در app.js — یکخطی، طبق قرارداد کف صعودی). بکاپهای timestamped: `static/*.bak-liveR-20261218-100545`.

## جدول ۱ — فیکسهای هفتگانهٔ مأموریت

| # | فیکس | محل | وضعیت |
|---|---|---|---|
| ۱ | گیت نقش: لانگپرس mute_speaker فقط با S.isRoomMod · «دعوت به صحنه» فقط مدیر · گارد داخلی modSheet | app-room.js drawUsers/loadHands/modSheet | ✔ هدلس: tests/verify_r5_role_gate.py 14/14 |
| ۲ | میک واقعی گوینده: setClientRole(host) + createMicrophoneAudioTrack + publish با درخواست مجوز؛ دکمهٔ «میک» جدا از «صدا»؛ اسلایدر حجم (room-vol)؛ حذف `t.stop()` از setPerUserAudioMuted (unmute برگشتپذیر)؛ suspend حذف از setRoomAudioMuted | app-room.js joinAudio/setMicMuted/setRoomVolume | ✔ node --check + هارنس؛ publish زندهٔ صدا نیاز به مرورگر با مجوز واقعی دارد (هارنس Agora را abort میکند) |
| ۳ | رویداد invite_speaker → شیت قبول/رد واقعی (قبول = become_speaker؛ رد = نادیده)؛ سیم یکبار با S._inviteWired از app-room.js (app.js دستنخورده — مالکیت ایجنت موازی) | app-room.js inviteSpeakerSheet | ✔ |
| ۴ | ادغام دو پنل مدیر: همهٔ گزینههای modSheet قدیمی به RoomMod منتقل شد (حالت صحنه، عنوان، خصوصی/عمومی، mute_all با تأیید، لینکها، بنر، permalink، become_speaker، advance_game، کلیپها، بازپخش، لغو دعوت، برداشتن عضو) — همه با pickUser از S.users یا مودال iOS؛ صفر prompt در app-room.js؛ modSheet فقط فالبک سبک با گارد isRoomMod | roommod.js (rmInput/rmConfirm/callRoomTool) | ✔ grep "prompt(" app-room.js = 0 |
| ۵ | چت: حذف پیام دیگران برای مدیر با endpoint زنده (خطای 404 → پیام صادقانه) · بنر چتبسته (فلگ سرور یا خطای ارسال) · سه پولینگ get_channel_messages → یک چرخهٔ pollDue("lc") · دیبانس ریاکشن ملایم (per user+emoji، 1200ms) | app-room.js | ✔ |
| ۶ | پیل وضعیت: updateRoomStat روی connection-state-change آگورا؛ تفکیک «میکروفون تو خاموش» از «صدای اتاق قطع»؛ ادغام Realtime.faState | app-room.js updateRoomStat | ✔ |
| ۷ | ظاهر: rx-float دسکتاپ (≥900px: ارتفاع 40vh، bottom 170px، z 60) · حذف opacity مردهٔ refx-1 · lc-del لمس ≥44px (::after) · کلاسهای جدید پیشونددار (room-vol/rv-l/lc-closed) | style.css | ✔ |

## جدول ۲ — حسابرسی عمیق گیت نقش (درخواست کارفرما)

هر کنش mutating اتاق → نقش → رندر UI → پاسخ خام سرور (curl با توکن شنوندهٔ واقعی 110170018، ۶ پراب با فاصلهٔ 3s) → حکم:

| کنش | نقش هدف | رندر برای غیرمدیر | پاسخ خام سرور (پراب زنده) | حکم |
|---|---|---|---|---|
| mute_speaker (لانگپرس) | مدیر | رندر نمیشود — هارنس: صفر درخواست | `{"success":false,"error_message":"Invalid channel ID"}` | ✔ گیت UI + سرور مرجع |
| invite_speaker (hacc) | مدیر | رندر نمیشود | همان الگو (اندپوینت زنده) | ✔ |
| dismiss_handraise_request (hdis) | مدیر | رندر نمیشود | — (اندپوینت پرابشدهٔ R2) | ✔ |
| make_moderator / block_from_channel / remove_chat_member / uninvite_speaker (RoomMod) | مدیر | پنل با S.isRoomMod=false باز نمیشود (هدلس: هارنس + verify_r2) | همان الگو | ✔ |
| enable/disable_channel_messages، mute_all، set_channel_title، make_channel_private/public، create_permalink، add/remove_channel_link، set_channel_banner، check_channel_link، disable_channel_clips/replay، channel_advance_game، create/get_poll | مدیر | همه داخل RoomMod؛ پنل گیتخورده | همان الگو | ✔ |
| delete_channel_message پیام دیگران | مدیر | lc-del فقط mine یا lcRoleOf(S.uid)=="mod" | endpoint زندهٔ R3؛ 404 → توست صادقانه | ✔ |
| end_channel | — | در UI هیچ مسیری نیست (عمداً — خروج کاربر فقط leave) | `Invalid channel ID` (اندپوینت زنده) | ✔ گپ پاریتی ثبت شد ولی حذف کامل اتاق خطرناک است — فقط با اکشن صریح کارفرما اضافه شود |
| become_speaker (دست بالا)، emoji_reaction، send_channel_message، vote، follow، wave، local mute | همه | درست برای همهٔ نقشها | — | ✔ (کنش عضوی، نه مدیریتی) |
| دعوت دوستان به اتاق (roomInviteSheet → invite_to_existing_channel) | همهٔ حاضران | رندر میشود | همان الگو | ◑ اپ رسمی دعوت را گستردهتر میگذارد؛ سرور مرجع است و رد نقش با توست فارسی صادقانه میرسد |
| RoomMod.open با S.isRoomMod=false (کنسول) | — | باز نمیشود | — | ✔ |
| modSheet() مستقیم با isRoomMod=false (کنسول) | — | باز نمیشود | — | ✔ |
| فراخوانی مستقیم api('mute_speaker') از کنسول | — | رخ میدهد (لایهٔ UI قابل بستن نیست) | سرور مرجع؛ رد نقش → توست فارسی | ◑ طبیعی — UI گیت UX است، امنیت روی سرور است؛ بدون اتاق زندهٔ واقعی نقش، پاسخ نقش سرور قابل پراب نبود (هیچ 429 نسوخت) |

مسیرهای غیرمستقیم: roomScreen کد آبجکت/نامعتبر را رد میکند (گارد موجود)؛ ch_room بازیابی با تازگی ch_room_t گارد دارد؛ deeplink /r/ کد خراب در REPORT-infrastructure ثبت است و مالکیتش app.js است (خارج مالکیت من — به گزارش عمومی رجوع شود).

شاهدها: static/shots/r5role_{mod,spk,lst}_room.png + shots/r3_*/r4_* تازه.

## گیتها
- `node --check` هر ۴ فایل ✔ · `tests/regress-all.py` 14/14 exit 0 ✔
- verify_r4_room_matrix 20/20 · verify_r2_roommod 26/26 · verify_r3_chat 21/21 · verify_r3_controls EXIT0 · **verify_r5_role_gate (جدید) 14/14**
- چهار چک تست به تغییر رفتار عمدی (فرمان کارفرما) بروز شد — پوشش قبلی حذف نشد: hacc فقط مدیر (r3_chat + چک مثبت مدیر در r4)، میک جدا از صدا (r3_controls)، pf-q در roommod (r4).
- هیچ mutate به اتاق واقعی زده نشد — پرابها روی کد اتاق ناموجود بودند و فقط شکل خطای اندپوینت را ثبت کردند.

## مانده / نکته
- publish واقعی میک و پیل «درحالصحبت» فقط با مرورگر + مجوز میک واقعی قابل اثبات است؛ هارنس صوتی ندارد. بقیهٔ مسیرها node/playwright اثبات شدند.
- ویجت موقت rt-lab (drawRoleTestWidget + کلاسهای rt-*) دستنخورده ماند.
