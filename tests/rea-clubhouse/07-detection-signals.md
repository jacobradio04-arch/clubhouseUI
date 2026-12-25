# ۰۷ — سیگنالهای تشخیص دستگاه/انبوهلاگین در کلابهاوس + فیکس اعمالشده

(REA از دکامپ APK و Clubdeck — باکسمالی تکدکس، نه حدس)

## پاسخ به سوال اصلی
کلابهاوس fingerprint سختافزاری ندارد. تنها ردیابی دستگاهی سمت کلاینت = هدر **CH-DeviceId**
(UUID تصادفی ماندگار per-install) + تلمتری سمت سرور (IP، زمانبندی، UA، session_id صادرشدهٔ سرور).

## سیگنالها
| سیگنال | مبدأ | deterministic؟ | وضعیت قبلی وباپ | فیکس اعمالشده |
|---|---|---|---|---|
| CH-DeviceId | کلاینت | بله (per-install) | per-browser + fallback هاردکد مشترک | **per-uid ماندگار** در ch-devices.json |
| CH-Session-Id | کلاینت | نه (per-run) | اصلاً فرستاده نمیشد | per-uid تازه per-restart |
| IP | سرور | — | تک-IP همه اکانتها | خارج کنترل فعلی (تک egress) |
| UA | کلاینت | بله | یکسان | یکسان ماند (طبیعی) |
| الگوی زمانی | سرور | — | بدون فاصله | صف 350ms + بکآف 45s (پکیج ضدthrottle) |
| rc_token/safety-net/integrity | کلاینت — در auth | optional | فرستاده نمیشد | نیازی نیست (فقط success اجباری) |

## فیکسهای پیادهشده (سبز، regress 14/14، bust 1798500035)
- server.py: ch_device_for() + ch_session_for() — fallback هاردکد حذف.
- app.js: DeviceId per-account (ch_dids) + freshLoginDevice در هر لاگین + settleDeviceId پس از موفقیت — پوشش password/OTP/signup/دستی؛ PubNub uuid per-account.
- app-profile.js، house-admin.js: DeviceId هاردکد حذف.
- اثبات زنده read-only: درخواست با توکن خودمان → ch-devices.json با UUID یکتا per-uid ساخته شد.

## صداقت — چه چیزی حل نمیشود
- تک-IP: throttle سطح IP (503ها) با DeviceId حل نمیشود؛ راهش multi-egress است (tests/multi-egress-notes.md).
- محدودیت اکانتی فعلی (پیام «بسته شده») فقط با سکوت چندساعته از طرف خود اکانتها آزاد میشود.
- اگر لاگینها از دستگاههای واقعی مختلف هم شده باشد، عامل اصلی IP مشترک است، نه DeviceId.
