# R2 — ابزار مدیر اتاق (roommod.js) — جدول حسابرسی

تاریخ: ۱۴۰۵/۱۲/۱۸ · گِیت: snap16b · bust فعلی index.html: 1798000000 (صعودی؛ گرهhouse-admin.js توسط ایجنت موازی اضافه شد و همان bust را دارد)

## شاهد زندهٔ curl (۱۴۰۵/۱۲/۱۸، توکن reprobe منقضی — 401 یعنی endpoint سمت upstream موجود است)
| endpoint | curl زنده (بدنهٔ {}) | نتیجه |
|---|---|---|
| make_moderator | POST clubhouseapi.com/api/make_moderator | **401** {"detail":"Invalid token."} ×۲ تکرار |
| block_from_channel | POST | **401** "Invalid token." |
| enable_channel_messages | POST | **401** "Invalid token." |
| disable_channel_messages | POST | **401** "Invalid token." |
| invite_to_existing_channel | POST | **401** "Invalid token." |
| report_incident | POST | **404** خام ×۲ تکرار → مرده در این گِیت |
| share_channel | POST | **404** خام ×۲ تکرار → مرده در این گِیت |

## جدول ابزار → endpoint → وضعیت زنده → UI کجا
| قابلیت | endpoint | وضعیت زنده | UI کجا |
|---|---|---|---|
| ارتقای کاربر به مدیر | make_moderator {channel, channel_id, user_id} | زنده (401 فقط بهخاطر توکن منقضی) | پنل مدیر → «ارتقای کاربر به مدیر» + quick-grid |
| بلاک کاربر از اتاق (با مودال تأیید) | block_from_channel {channel, channel_id, user_id} | زنده (همان) | پنل مدیر → «بلاک کردن کاربر از اتاق» + quick-grid |
| روشن کردن چت اتاق | enable_channel_messages | زنده (همان) | پنل مدیر → «روشن کردن چت اتاق» |
| قطع چت کل اتاق | disable_channel_messages | زنده (همان) | پنل مدیر → «قطع چت کل اتاق» + quick-grid |
| دعوت به اتاق (picker دوستان + گویندههای اخیر) | get_followers + get_recent_channels_speakers → invite_to_existing_channel {channel, user_id} | زنده | پنل مدیر → «دعوت کاربر به این اتاق» + quick-grid |
| گزارش مورد | report_incident | **مرده (404)** — غیرفعال صادقانه، tooltip/پیام فارسی «در نسخهٔ فعلی سرور کلابهاوس در دسترس نیست (404)»، بدون call | پنل مدیر → ردیف rm-dead |
| اشتراکگذاری سروری اتاق | share_channel | **مرده (404)** — غیرفعال صادقانه + جانشین فعال «کپی لینک اتاق» | پنل مدیر → ردیف rm-dead + «کپی لینک اتاق» |

## گیتها
- node --check: roommod.js ✓ app.js ✓
- regress-all.py: 14/14 سبز، exit 0
- اثبات هدلس: tests/verify_r2_roommod.py — 26/26 سبز exit 0 (موک join_channel با is_moderator؛ مسیر کلیک UI تا POST برای هر ۵ endpoint زنده + اثبات بدون-call برای دو مرده + گارد غیرمدیر + مودال تأیید + وضعیت عملیات + حالت خالی)
- اسکرینها: shots/r2_mod_panel.png، shots/r2_pick_user.png، shots/r2_invite_picker.png
- بکاپها: /root/clubweb-study/backups/*.20261218-044049.bak و *.final.bak
- bust: صعودی (1797832200 → 1798000000)

## نکات UX کارفرما (اعمال شد)
- گرید دسترسی سریع یکلمسی (۴ کنش پرتکرار، هدف لمسی ≥44px)، تیتر + دکمهٔ بستن ✕ مشخص در هر شیت، سلسلهمراتب (quick-grid بالای جزئیات)، مودال تأیید قرمز برای بلاک، خط وضعیت عملیات (در حال ثبت/✓/خطا)، حالت خالی راهنمای فارسی در picker ارتقا و دعوت، فیلتر زندهٔ نام در هر دو picker.
- DM گروهی در این وباپ وجود ندارد (قابلیتی برای آن سیمکشی نشده) — اگر لازم شد فیبل جدا لازم است.
