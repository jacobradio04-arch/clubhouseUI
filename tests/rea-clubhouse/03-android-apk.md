# منبع ۳ — اپ اندروید رسمی (com.clubhouse.app، v26.12.03)

منبع: XAPK از آینهٔ عمومی → base apk (کد) + config.arm64_v8a. jadx decompile کامل موجود در `/root/apks/jadx_out` (۱۵۱MB سورس دکامپایل‌شده).

## ۱) اندپوینت‌ها — ۳۴۶ route از sweep انوتیشن Retrofit (شواهد: scripts/apk_all_routes.txt)
- ۳۱۵ POST (`@tq7`) و ۳۱ GET (`@yt4`)
- خدمت اصلی `ClubhouseApi` + خدمت‌های hidden (chat/DM، wave، invite، feed، rating، hyperview…) که sweep درختی فقط بار دوم نشان داد.
- مسیرهای مهم اتاق: `join_channel`, `preview_join_channel`, `surfer_join_channel`, `get_channel`, `get_channel_audience`, `get_channel_banner`, `active_ping`, `replay_active_ping`
- Auth: `start_phone_number_auth`, `complete_phone_number_auth`, `resend_phone_number_auth`, `complete_password_auth`, `call_phone_number_auth`, `complete_flash_call_auth` ← **دو مسیر جدید تأییدی: تماس صوتی OTP و فلش‌کال**

## ۲) کلیدها (دکست/سورس)
| کلید | مقدار |
|---|---|
| PubNub pub | `pub-c-6878d382-5ae6-4494-9099-f930f938868b` |
| PubNub sub | `sub-c-a4abea84-9ca3-11ea-8e71-f2b83ac9263d` |
| Agora | `938de3e8055e42b281bb8c6f69c21f78` |
| کلید ۳۲هکسی دوم | `3db7bc1d6a5b1ed5504cbad8d337edf4` (احتمالاً Instabug/RevenueCat-adjacent — نیازمند ردگیری callsite) |
| SDKهای پولی | RevenueCat (`api.revenuecat.com`), Stripe, Instabug (`api.instabug.com/sdklogs`), Branch (`api2.branch.io`), Giphy (`api.giphy.com`) |

URLهای کامل: scripts/apk_urls.txt (۸۵ مورد).

## ۳) هدرهای دقیق درخواست (از string pool دکست — مجموعهٔ کامل ۱۱ هدر)
```
CH-UserID, CH-DeviceId, CH-AppVersion, CH-AppBuild, CH-Locale,
CH-DeviceMfr, CH-DeviceModel, CH-Keyboards, CH-Session-Id,
CH-Storefront-Country-Code (+Languages)
```
- دو prefix مجاز `Authorization`: `Token ` و `Bearer ` (هر دو در دکست؛ Token برای clubhouseapi).
- لیست کامل هدر = **غنی‌تر از دسکتاپ**؛ CH-DeviceMfr/CH-DeviceModel/CH-Keyboards/CH-Session-Id/CH-Storefront-Country-Code فقط در APK هستند — کلاینت ما می‌تواند آنها را شبیه‌سازی کند.

## ۴) مکانیسم device registration / fingerprint
- کلاس‌های `DeviceCache.kt`, `DeviceIdentifiersFetcher.kt`, `DeviceSharedPreferences.kt` در سورس؛ DeviceId یک UUID پایدار ذخیره‌شده در SharedPreferences است (نه fingerprint سخت‌افزاری).
- فیلد `auth_token` + endpointهای auth در جدول؛ `Token retrieval failed` لیترال‌ها نشان می‌دهد توکن‌گیری کانال (Agora) از پاسخ join_channel می‌آید.
- ریت‌لیمیت و باطل‌سازی توکن روی لاگین از دستگاه جدید (تست زندهٔ قبلی).

## ۵) محدودیت این دوره
کلاس‌های interceptor هدر (سازندهٔ CH-*) در خروجی bulk jadx حذف شده‌اند (رفتار مستند bulk-run)؛ بازیابی تک‌کلاس با `jadx --single-class` ممکن است اما اسم کلاس باید از ردگیری ref رشته‌ها درآید — مقدار هدرها از string pool کامل استخراج شد (بالا) و برای پورت کافی است.
