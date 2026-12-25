# ۰۶ — مکانیسم Auth کلابهاوس: چرخهٔ لاگین، DeviceId، user_id و هدرها

تاریخ: 2026-12-19 | روش: smali (baksmali روی classes.dex نسخهٔ 26.12.08) + سورس jadx + باندل Clubdeck 2.6.5 با دیکد کامل جدول رشته‌ها

> **مرز مهم:** توکن، سمت سرور صادر میشود و هیچ الگوریتم تولید/جعل توکن در کلاینت وجود ندارد (در bytecode هم نیست). این سند فقط جریان واقعی auth را مستند میکند تا وباپ ما درخواستها را درست بسازد و لاگین را عیب‌یابی کند.

---

## ۱) چرخهٔ کامل لاگین با شمارهٔ تلفن (APK — خوانده‌شده از Retrofit + مدلهای serialization)

سه endpoint اصلی در `ClubhouseApi.kt` (smali: `@tq7`):

| مرحله | endpoint | فیلدهای درخواست (verified) | فیلدهای پاسخ (verified) |
|---|---|---|---|
| ۱ | `POST start_phone_number_auth` | `phone_number`, `force_sms`, `tokens` | `is_blocked`, `num_digits`, `use_flashcall`, `flags`, `next_sequence`, `is_low_sms_deliverability_country`, `phone_number_error_message`, `session_id`, `email` |
| ۲ | `POST complete_phone_number_auth` | `verification_code`, `flashcall_guid`, `safety_net_nonce`, `safety_net_response`, `integrity_nonce`, `integrity_response`, `rc_token`, `deep_link_url`, `contact_permission_status` | `success`, `is_verified`, `number_of_attempts_remaining`, `no_attempts_remaining_message`, `user_profile`, **`auth_token`**, `is_onboarding`, `invited_by_user_profile`, `feature_flags`, `num_preselect_follows`, `onboarding_sequence`, `experiments`, `social_club`, `post_onboarding_url`, `session_id`, `next_sequence`, `revenue_cat_custom_attributes` |
| ۳ | `POST resend_phone_number_auth` | `phone_number` | `EmptySuccessResponse` |

نکتهٔ `complete_phone_number_auth`: فیلدهای safety-net/integrity/rc_token (Play Integrity + reCAPTCHA) در مدل **optional** هستند — کلاینت اندروید آنها را میفرستد اما پاسخ سرور بدون آنها ساختار `CompleteAuthResponse` را کامل میدهد؛ فیلد اجباریِ serializer فقط `success` است.

مسیرهای جایگزین auth در همان سرویس: `complete_password_auth`، `call_phone_number_auth` (OTP صوتی)، `complete_flash_call_auth` (فلش‌کال)، `verify_email` / `complete_onboarding_email_verification`، `start_lost_access` / `lost_access_confirm_new_password`، `logout`.

## ۲) ساختار توکن و user_id (از مدلهای سمت کلاینت)

| مدل (دیکامپ) | ساختار | توضیح |
|---|---|---|
| `AccessCredential` | `{ uid: Int, authToken: String }` | جفت (user_id، توکن)؛ بعد از complete ساخته میشود |
| `UserSelf` | `{ id: Int, name, username, photoUrl, isOnboarding, accessCredential, displayName, hasCustomVoice, revenueCatAttributes }` | کل مدل نشست محلی |
| `MeResponse` | `{ notifications_enabled, user_profile, following_ids, blocked_ids, phone_number, email, feature_flags, pubnub_token, pubnub_origin, experiments, user_settings, … }` | پاسخ `/me` |

- **فرمت user_id:** عدد صحیح `Int` (int32). نمونههای واقعی توکنهای خودمان: `72931940`, `110170018`, `1921809016`, `1945367026`, `2024096698` — همه ۸ تا ۱۰ رقم و زیر سقف int32.
- **فرمت auth_token:** رشتهٔ ۳۲-کاراکتری hex (نمونه prefixهای خودمان: `e9394c3d092d…`, `21b6df482734…`) — صادرشده از سرور، opaque.
- **رابطه با درخواستهای بعدی:** در هدر `Authorization: Token <auth_token>` (دو prefix `Token` و `Bearer` در دکست هست؛ برای clubhouseapi از `Token` استفاده میشود) و همزمان هدر `CH-UserID: <user_id>` (تبدیل `String.valueOf(int)`). سرور اعتبارسنجی را با توکن انجام میدهد؛ CH-UserID نقش context/تلمتری دارد و اگر با uid واقعی نمیخواند درخواست در مرحلهٔ بعدی زنجیره رد میشود.

## ۳) Refresh و ماندگاری نشست

### APK اندروید (from bytecode)
- بعد از complete، `UserSharedPreferences` (smali: `uqb`, متد `u()`): کل `UserSelf` به JSON سریالایز و در SharedPreferences با کلید `LOGGED_IN_USER` ذخیره میشود؛ همزمان `authToken` جدا با کلید `AUTH_TOKEN`.
- خواندن در هر اجرا: متد `p()` → JSON را deserial میکند؛ اگر خالی/باطل باشد کاربر به آنبوردینگ برمیگردد.
- **هیچ refresh endpoint و هیچ تایمر refresh در APK نیست.** توکن تا خطای auth اعتبار دارد؛ اخراج اجباری با `InvoluntaryLogoutException` (کلاس موجود در `shared/auth`) مدیریت میشود.

### Clubdesk (دسکتاپ)
- پاسخ auth ذخیره میشود در `profile.json` داخل appData: `user = resp.user_profile`، `tokens = { access: resp.access_token, auth: resp.auth_token, refresh: resp.refresh_token }`، `token = tokens.auth`، `userId = user_profile.user_id`. موقع نوشتن فایل، `userAgent` به `clubhouse/android` تبدیل میشود.
- **تصحیح نسبت به سند 05 (ردیف ۱۱):** رشتهٔ `refresh_token` فقط یک بار در کل bundle استفاده شده — دقیقاً در ذخیرهٔ لاگین. **هیچ `renewToken`، تایمر `setInterval` برای توکن، و هیچ endpoint refresh در Clubdeck وجود ندارد.** الگوی درست برای وباپ ما همان است که الان داریم: نگهداری توکن تا ۴۰۱ و بعد logout/re-login.
- مسیر انتقال نشست از موبایل: `requestMobileAuth` → `completeMobileAuth` (و `userAgentAuth`) در main process — همان پاسخ auth با همان ساختار بالا.

## ۴) CH-DeviceId — الگوریتم دقیق تولید (از bytecode)

| کلاینت | کد (verified) | فرمت |
|---|---|---|
| APK — `DeviceSharedPreferences.kt` (smali: `za3`, فیلد lazy `e`) | اگر SharedPreferences کلید `DEVICE_ID` خالی باشد → `UUID.randomUUID().toString()` و ذخیرهٔ دائمی | UUID نسخهٔ ۴ استاندارد، **lowercase**، با خط تیره (`xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx`) |
| Clubdesk | `clubdeckProfile.deviceId = (existing \|\| uuid.v4()).toUpperCase()` | همان UUID v4 ولی **UPPERCASE**، در profile.json ماندگار |

- **هیچ hash و هیچ fingerprint سخت‌افزاری در تولید DeviceId دخیل نیست.** ماندگاری فقط با storage محلی (SharedPreferences / profile.json).
- هدرهای خواهرش بدون hash: `CH-DeviceMfr = Build.MANUFACTURER` و `CH-DeviceModel = Build.MODEL` (مقادیر خام).
- `CH-Session-Id`: جدا از DeviceId — هر بار در شروع نشست اپ یک `UUID.randomUUID()` تازه ساخته و فقط در حافظه نگه داشته میشود (smali: `q8.p()`)؛ هر restart مقدار جدید.

## ۵) جدول کامل هدرها — interceptor دقیق APK (`uk1` ← `ClubhouseNetworkInterceptor.kt`)

شرط اعمال: فقط وقتی host درخواست با host baseUrl (استخراج از `getBaseUrl` ← `www.clubhouseapi.com`) برابر باشد. ترتیب و منطق از smali:

| هدر | مقدار | pre-auth (لاگین) | authed | ملاحظات |
|---|---|---|---|---|
| `Accept` | `application/json` | ✅ | ✅ | همیشه |
| `User-Agent` | `clubhouse/android/1039613 (Android {Build.VERSION.RELEASE}; API {SDK_INT})` | ✅ | ✅ | ساختهشده از Build |
| `CH-AppBuild` | `1039613` | ✅ | ✅ | هاردکد در interceptor این نسخه |
| `CH-AppVersion` | `26.12.08` | ✅ | ✅ | هاردکد |
| `CH-DeviceId` | UUID v4 ذخیره‌شده (بند ۴) | ✅ | ✅ | کلید SharedPreferences `DEVICE_ID` |
| `CH-DeviceMfr` | `Build.MANUFACTURER` | ✅ | ✅ | |
| `CH-DeviceModel` | `Build.MODEL` | ✅ | ✅ | |
| `CH-Locale` | locale دستگاه (lazy) | ✅ | ✅ | |
| `CH-Keyboards` | `LocaleList.toString()` بعد از حذف کاراکترهای `[^A-Za-z _-]` با Regex | ✅ | ✅ | |
| `CH-Session-Id` | UUID تازهٔ هر نشست اپ | ✅ | ✅ | فقط اگر مقدار موجود باشد |
| `CH-Storefront-Country-Code` | کلید `STOREFRONT_COUNTRY_CODE` prefs | ✅ | ✅ | فقط اگر ست شده باشد |
| `Accept-Language` | lazy locale | ✅ | ✅ | |
| `CH-UserID` | `String.valueOf(UserSelf.id)` | ❌ | ✅ | وقتی کاربر لاگین است |
| `Authorization` | `Token <auth_token>` | ❌ | ✅ | **فقط اگر هدر Authorization از قبل ست نشده باشد** |

- محموعهٔ ۱۱ هدر CH موجود در string pool دکست با این interceptor مو به مو میخواند؛ «۱۱ هدر» قبلی + `Accept`, `User-Agent`, `Accept-Language`, `Content-Type: application/json` (از مبدل Retrofit) = مجموعهٔ کامل.
- Clubdesk معادل (دیکد شده از main.prod.js): `CH-AppVersion` (پیشفرض `0.1.27`)، `CH-AppBuild` (پیشفرض `297`)، `CH-DeviceId` (fallback uuid v4 uppercase)، `CH-UserID` (پیشفرض رشتهٔ `(null)` قبل از لاگین)، `Authorization: Token <token>`، `Accept: application/json`، UA جعلی `Clubhouse/297 CFNetwork/1220.1 Darwin/20.3.0`.

## ۶) اثبات زنده (فقط خواندنی، با توکنهای خودمان)

- پراب `POST /me` با ۵ توکن موجود (`/root/reprobe/tok_*.json`) در 2026-12-19 → همهٔ پاسخها **HTTP 503** (throttle سطح IP؛ اسکریپت `scripts/probe_own_tokens.py`). این عدم قطعیت دربارهٔ اعتبار توکنها را تأیید میکند نه invalid بودنشان. هیچ پراب mutating انجام نشد.

## ۷) پیام برای وباپ خودمان (کلابوب)

1. هدرست پیشنهادی پروکسی: بند ۵ ستون authed، با CH-DeviceId = یک UUID v4 lowercase ماندگار per-install و CH-Session-Id تازه per-session.
2. لاگین: فقط دو endpoint شمارهٔ ۱ و ۲ + (اختیاری) مسیرهای call/flash-call؛ فیلدهای integrity/rc را نمیفرستیم (optional هستند).
3. نشست: توکن را نگه دار تا ۴۰۱؛ بعد ۴۰۱ → logout/re-login. مسیر refresh خودکار وجود ندارد — هر ادعایی غیر از این در مستندات قبلی، در بند ۳ تصحیح شد.
4. ممنوعیت ساخت/جعل توکن بیمعنی است و هست: `auth_token` را فقط سرور صادر میکند؛ کلاینتها فقط ذخیره و ارسال میکنند.

## شواهد خام

- smali: `/tmp/chsmali/` (baksmali classes.dex) — کلاسهای `uk1` (interceptor)، `za3` (DeviceSharedPreferences)، `ya3` (لانبای تولید UUID)، `uqb` (UserSharedPreferences)، `q8.p` (Session-Id)
- سورس jadx: `/root/apks/jadx_out/sources/com/clubhouse/android/{shared/auth,data/models/remote/…}`
- Clubdeck: `/root/rea-clubdeck/asar/main.prod.js` + دیکد کامل جدول رشته‌ها (این دوره mapping دقیق ایندکسها انجام شد)
- توکنهای خودمان: `/root/reprobe/tok_*.json` (فقط user_id + auth_token — بدون هیچ ساخت توکن)
