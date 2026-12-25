# گزارش امنیتی سه کلاینت رسمی کلابهاوس — وب / اندروید / کلابدک

تاریخ: 2026-12-25 — اسکن ایستا و غیرتهاجمی (فقط GET عمومی، بدون لاگین، بدون ارسال درخواست مهاجمه). تفکیک واضح: ایراد امنیتی از سرویس رسمی. هر یافته: شدت + شاهد فایل/رشته. چیزی که تأییدنشده: UNVERIFIED.

## جدول خلاصه
| کلاینت | بحرانی | بالا | متوسط | کم/اطلاعاتی |
|---|---|---|---|---|
| وباپ clubhouse.com | ۰ | ۱ | ۶ | ۲ |
| اپ اندروید 26.12.08 | ۰ | ۰ | ۳ | ۳ |
| کلابدک 2.6.5 (Electron) | ۲ | ۱ | ۲ | — |

## مهم‌ترین یافته‌ها
1. 🔴 بحرانی (کلابدک): nodeIntegration:true + contextIsolation:false + remote module فعال → هر XSS در رندرر = اجرای کد کامل با دسترسی Node
2. 🔴 بحرانی (کلابدک): توکنهای access/refresh با writeFileSync plaintext در profile.json (رمزنگاری با کلید هاردکد "ncrypt-js" فقط یک نقطه)
3. 🟠 بالا (وباپ): فلگ enableAuthApiBypass درخواستها را با پاسخهای شبیهسازی شده authApiOverrides جایگزین میکند (بدون رفتن به سرور)؛ enableMicPermissionBypass فقط گیت UI مجوز میک را حذف میکند (دورزدن کامل مجوز OS نیست)
4. 🟠 بالا (کلابدک): ~۲۳۰ کانال ipcMain.handle شامل auth کامل اکانت + آپدیتر بدون publisherName روی Electron 12 EOL
5. 🟠 متوسط-بالا (اندروید): نبود cert pinning — CertificatePinner حاضر ولی صفر pin sha256 ثبتشده → MITM ممکن روی ترافیک API
6. 🟠 متوسط (اندروید): cleartext مجاز (NSC ناقص) + دیپلینک clubhouse:// جعلپذیر با ۱۵ فیلتر URI شامل auth-redirect/native-redirect
7. 🟠 متوسط (وباپ): CSP/HSTS/Permissions-Policy مفقود از پاسخهای واقعی (curl -I)؛ endpointهای بدون احراز: گست join فقط با recaptcha_token+session_id، redeem_invite_link فقط با invite_code؛ invite_code/deeplink_path جعلپذیر از __NEXT_DATA__
8. ⚪ کلیدهای هاردکد هر سه (Agora AppID، PubNub، Giphy، reCAPTCHA sitekey، Branch، Stripe pk) — عمومی سمتکاربر، secret سروری صفر

## مثبتها
اندروید: allowBackup=false، debuggable=false، providerها همه غیر-exported، بدون URL http واقعی. وباپ: XFO/nosniff/COOP موجود. کلابدک: پنجره فقط file:// لود میکند، ضدMITM با چک issuer گواهی.

## سرویس رسمی (ایراد نیست)
نقشها سمت سرور کلابهاوس اعمال میشود؛ فلگهای bypass فقط UI کلاینت را دور میزنند؛ endpointهای گست/دعوتنامه طراحی رسمی هستند.

## Limitations صادقانه
- اثر سروری bypassها و یکبارمصرف بودن invite_code: UNVERIFIED (فقط GET)
- لندینگهای fraternity در این نسخه آرتیفکتها یافت نشد (UNVERIFIED)
- DexGuard: obfuscation شدید؛ تحلیل منطق سطح روش ناممکن — محدود به string-pool/مرجع API
- Rawها: /tmp/chweb/ (وب)، /root/clubhouse-xapk/ (اندروید + manifest_decoded.xml و nsc_decoded.xml)، /root/rea3/clubdeck/out/*.decoded.js (کلابدک)

---
# گزارش اسکن امنیتی سمت کلاینت — clubhouse.com

**دامنه:** فقط حفرههای سمت کلاینت (آرتیفکتهای استاتیک Next.js در `/tmp/chweb/` + هدرهای GET واقعی سایت). buildId: `Y2QCsxqwmXMN-I_byRDW_`
**روش:** فقط GET عمومی، بدون لاگین، بدون ارسال درخواست مهاجمه به APIها. هیچ endpoint فعالی فقط با ارسال درخواست تست نشده — استفاده از کلمه «بدون احراز» یعنی «بدون هیچ توکن/پارامتر احراز در کد فراخوانی»، نه آزمون سرور.
**تاریخ:** ۲۵ دسامبر ۲۰۲۶

---

## ۱. فلگهای دیباگ bypass ( شدت: بالا )

فایل شواهد: `__next_static_chunks_29cw9s6i7492c.js`

- `enableAuthApiBypass:!1,enableMicPermissionBypass:!1,authApiOverrides:[]` — پیشفرض خاموش و ذخیرهشده در استور (`get enableAuthApiBypass(){return new d().get(...)}`)، پس از ریلود بازنشانی نمیشود.
- **چه چیزی دور زده میشود:**
  - `enableAuthApiBypass`: لایه API یک `bypass` دارد — `bypass({data,endpoint,method,params}){ if(!r.H.enableAuthApiBypass) return {bypass:!1}; ... r.H.authApiOverrides.find(r=>r.endpoint===t&&r.method===n ...)` — یعنی وقتی فعال باشد، درخواستهای API با «پاسخهای شبیهسازیشده» از `authApiOverrides` پاسخ داده میشوند و به سرور نمیرند (حالت کالکشن/دموی آفلاین).
  - `enableMicPermissionBypass`: همراه با `showMicScrim:!1` و `BETA_PROTOTYPE_DEFAULT_SETTINGS_OVERRIDES` فعال میشود — دور زدن گیت مجوز میکروفون در UI وب (زمانی که میکروفون در سطح مرورگر اجازه داده نشده، محدودیت UI حذف میشود). دورزدن کامل مجوز OS نیست.
- **فعالساز در کد:** `ez.H.enableAuthApiBypass=!0,ez.H.enableMicPermissionBypass=!0,ez.H.authApiOverrides=n` فقط وقتی `e=eq[r]` (کالکشن تنظیمشده) موجود باشد — یعنی مسیر کالکشن/بتا.
- **ریسک:** فلگها در localStorage استور ذخیره میشوند؛ دستکاری دستی از کنسول (بدون تغییر باینری) میتواند API-bypass را فعال کند و رفتار کلاینت را از حالت سرور منحرف سازد. شدت «بالا» برای دستکاری UX/امنیت کلاینت؛ تأثیر مستقیم سروری **UNVERIFIED**.

## ۲. window.__ch_* ( شدت: کم )

سطح HTML صفحات (`pg_home.html`, `pg_signin.html`, `pg_host-hub.html`, `prof.html`): کانتینرهای DOM با id/نامهای `__ch_deeplink_subview`، `__ch_interstitial_container`، `__ch_overlay`، `__ch_smart_toast`، `__ch_squircle(_path_container)`، `__ch_feed_container`.
داخل چانک: `__ch_recaptcha_v`، `__ch_record_debug_value`، `__ch_query_param_update`، `__ch_storage_update`، `__ch_update_header_title`، `__ch_pwa_styles`، `__ch_instant_hallway_snap_scroll`.
**نتیجه:** اینها hookهای داخلی وباپ (نه API عمومی) هستند — نقاط دستکاری اعلان/عمق لینک/توکن reCAPTCHA از کنسول. نفوذپذیری مستقل نیستند؛ کم.

## ۳. Endpointهای بدون احراز در کد فراخوانی ( شدت: متوسط — تأثیر سروری UNVERIFIED )

`__next_static_chunks_29cw9s6i7492c.js`:
- **مسیر مهمانِ گوشدادن (join path):**
  - `WEB_LISTENER_JOIN`: `POST {invite_code, name, recaptcha_token, session_id, ...staff_token?}` — احراز از طریق `recaptcha_token` + `session_id`، بدون کوکی کاربر. یعنی ورود مهمان صرفاً با توکن reCAPTCHA سمت کلاینت گیت میشود.
  - `WEB_LISTENER_ACTIVE_PING` و `WEB_LISTENER_LEAVE`: فقط `{session_id, staff_token?}` — هیچ توکن احراز کاربر.
  - `GET_HIGHLIGHT = /web_api/get_highlight/${e}/`، `GET_REPLAY_CHANNEL[_CHUNK] = /web_api/get_replay_channel/${e}[/${t}]` — شناسه در path، بدون پارامتر احراز در کد.
  - `LOG: "/__log"` — endpoint لاگ عمومی.
  - `JOIN_WEB_LISTENING_CHANNEL: /web_api/join_channel/${e}/` و `JOIN_CHANNEL` با `{channel}`.
- **دعوتنامهها:**
  - `JOIN_CONVO_BETA: "/redeem_invite_link"` با `{invite_code, phone_number, email, source}` (`sendAsFormData:!0`).
  - `SOCIAL_CLUB_INVITE: "/join_social_club_from_invite"` با `{phone_number, invite_code}`.
  - `GET_INVITE_CONVERSATION: "/web_api/get_invite_conversation"` — فقط با شناسه/کد دعوت.
- **احراز پیامکی وب:** `start_phone_number_web_auth` / `complete_phone_number_web_auth {phone_number, verification_code, web_rc_token, invite_code}` / `resend_phone_number_auth {phone_number, tokens:{web_rc_token}}` — گیت کد تأیید با `web_rc_token` (reCAPTCHA وب). نرخسنجی و امکان enumerate شماره/کد **UNVERIFIED** (تست نشد).

## ۴. کلیدهای لو رفته در باندل ( شدت: متوسط )

همه در `__next_static_chunks_29cw9s6i7492c.js` (سختکد شده، مستقل از env):
| کلید | مقدار |
|---|---|
| Agora App ID | `3489b00d5d104a45a00513316a32d3e4` |
| PubNub publish | `pub-c-c1276215-1562-4329-ad65-ba7889a6f6dc` |
| PubNub subscribe | `sub-c-0199cb66-9ec6-11ea-9123-e6a08f73ae22` |
| PubNub origin | `clubhouse.pubnubapi.com` |
| reCAPTCHA site key | `6Lf8IJcsAAAAAHr6Puq4KiD0A7jnz0ndgJUihuN2` |
| Giphy API key | `SRLj4jEX3SL4TDpxmVyGKBR96NjFv4Nx` |
| Marker.io key | `6362b73aade6d7dd1975e893` |

Agora App ID و PubNub subscribe key ماهیتاً عمومی/کلاینتاند اما پابلیش PubNub اگر با channelهای نامحدود استفاده شود میتواند انتشار پیام دهد (قابل بلاک در پنل PubNub — **UNVERIFIED** که restricted است). هیچ سرور secret (sk_live/AKIA و امثال آن) یافت نشد.

## ۵. مسیرهای پنهان ( شدت: کم )

`buildManifest.js` (routes ثبتشده):
- `/host-hub` — صفحه پنهان از ایندکس: `metaProps.no_index:true` (شواهد در `pg_host-hub.html`). با GET عادی 200 برمیگرداند (تأیید شد).
- `/auto-redirect-test` — صفحه تست در پروDUCTION باندل.
- `/j/join/[inviteCode]`، `/invite/[inviteCode]`، `/ch2/invite/[inviteCode]`، `/i/[slug]/[inviteCode]` — چهار مسیر موازی دعوتنامه.
- لندینگهای «fraternity»: **هیچ رشتهای با این نام در هیچ آرتیفکتی یافت نشد** — ادعای وجودشان **UNVERIFIED** (فقط مسیرهای بالا در buildManifest موجودند).

## ۶. کنترلهای هدر — GET واقعی سایت ( شدت: متوسط )

`curl -sI https://www.clubhouse.com/` (و `/host-hub` و یک chunk استاتیک):
- **موجود و درست:** `x-frame-options: DENY`، `x-content-type-options: nosniff`، `referrer-policy: strict-origin-when-cross-origin`، `cross-origin-opener-policy: same-origin`، کوکی `__cf_bm` با `HttpOnly; Secure; SameSite=None; Partitioned`، `csrftoken` با `SameSite=Lax; Secure`.
- **مفقود:**
  - `Content-Security-Policy` — **هیچ پاسخی CSP ندارد** (بحرانیترین فقره هدر؛ با وجوداین چون اسکریپتها self-hosted اند، کاهش ریسک دارد).
  - `Strict-Transport-Security` (HSTS)، `Permissions-Policy`، `Cross-Origin-Resource-Policy` — همه مفقود.
- نکته: `/` پاسخ `cache-control: public, max-age=14400` دارد که برای صفحه پویا/لاگینمحور نامتعارف است (صفحه از CF کش عمومی میشود؛ pg_home.html نشان میدهد `webAnalytics.windowId` per-request در HTML است — ریسک واقعی کم، اما قابل بهبود).

## ۷. جعلیپذیری دعوتنامه / دیپلینک ( شدت: متوسط )

- `redeem_invite_link` و `join_social_club_from_invite` هر دو صرفاً `invite_code` را در POST میبرند؛ کد دعوت یک رشته قابل حدس/دستکاری از URL مسیر (`/i/[slug]/[inviteCode]` و مشابه) است. اعتبارسنجی سمت سرور (یکبارمصرف بودن، امضا) **UNVERIFIED**.
- دیپلینک: URLهای نصب `https://clubhouse.app.link/app?%24deeplink_path=<route>&%24fallback_url=...` در `__NEXT_DATA__` همه صفحات ساخته میشوند؛ مقدار `%24deeplink_path` از روت صفحه میآید. جعلی `deeplink_path` میتواند کاربر را به مسیر دلخواه داخل اپ بفرستد — قابلیت اهرم (open-redirect در اپ) **UNVERIFIED** و به رفتار Branch SDK بستگی دارد.
- `staff_token` پارامتر اختیاری در join/ping/leave است — اینکه مقدارش چطور تولید/اعتبارسنجی میشود در باندل یافت نشد (**UNVERIFIED**).

---

## خلاصه شدت
- **بحرانی:** — (هیچ یافته تأییدشده بحرانی سمت کلاینت)
- **بالا:** فلگهای `enableAuthApiBypass`/`enableMicPermissionBypass` با استور ماندگار و مسیر فعالسازی در کد
- **متوسط:** CSP/HSTS/Permissions-Policy مفقود؛ کلیدهای Agora/PubNub/Giphy/reCAPTCHA هاردکد؛ endpointهای مهمان/دعوت بدون احراز در کد فراخوانی؛ جعلیپذیری invite_code/deeplink_path
- **کم:** window.__ch_*؛ `/auto-redirect-test` و `/host-hub` پنهان؛ cache-control عمومی صفحه اصلی

## موارد UNVERIFIED
1. اثر واقعی bypass فلگها روی سرور (فقط مسیر کلاینت تأیید شد)
2. محدودیت publish key PubNub
3. نرخسنجی/enumeration در auth پیامکی و endpointهای مهمان
4. یکبارمصرف/امضای invite_code
5. اهرم deeplink_path در اپ موبایل
6. لندینگهای «fraternity» (در آرتیفکتها یافت نشد)
# گزارش اسکن امنیتی APK کلابهاوس

**موضوع:** `clubhouse-26.12.08.xapk` — پکیج `com.clubhouse.app`
**نسخه:** versionName `26.12.08` / versionCode `1039613` — minSdk `32`، targetSdk `37` (compileSdk 37)
**تاریخ اسکن:** 2026-12-25 — **روش:** ایستا و غیرتهاجمی فقط-خواندنی (بدون هیچ درخواست GET/POST به سرورهای کلابهاوس)
**ابزار:** androguard 4.1.4 + apkInspector (موجود در محیط)، تجزیه AndroidManifest.xml و resources.arsc، اسکن بایت‌سطحی ۵ فایل DEX
**محل باز‌شده:** `/root/clubhouse-xapk/` (base = APK اصلی، xapk/ = ۲۲ اسپلیت)

**شواهد خام:** `/root/clubhouse-xapk/audit_scan_evidence.txt`، `/root/clubhouse-xapk/manifest_decoded.xml`، `/root/clubhouse-xapk/nsc_decoded.xml`

---

## ۱. محدودیت‌ها و صادق‌گویی درباره کد رمزشده

- کد تحت **obfuscation شدید DexGuard** است: نام کلاس‌ها به شناسه‌های بی‌معنی (مثل `Lwi;`، `CgBRfBglC`، `psUtGsditfPMwWD`) و بخش بزرگی از رشته‌ها به‌نظر string-encrypt شده می‌آیند. **ادعای «~۲۰ فایل DexGuard رمزِ قابل بازگشایی نیست» در پوشه فعلی تأیید نشد (UNVERIFIED):** در XAPK استخراج‌شده فقط ۵ فایل DEX معمولی در `base/` وجود دارد و هیچ فایل DEX/JAR جداگانه‌ی رمزشده‌ای پیدا نشد؛ اما به‌دلیل obfuscation، بازسازی منطق سطح روش‌ها ممکن نیست و تحلیل محدود به string-pool و مراجع API است.
- اپ اصلی Kotlin است اما `base/assets/index.android.bundle` یک **باندل React Native** هم هست (Hyperview) که جداگانه اسکن شد.

---

## ۲. یافته‌ها با شدت

| # | یافته | شدت |
|---|---|---|
| ۱ | نبود Certificate Pinning | **متوسط‌رو به بالا (Medium-High)** |
| ۲ | networkSecurityConfig ناقص — مسدودسازی cleartext تنظیم نشده | **متوسط (Medium)** |
| ۳ | دیپ‌لینک جعل‌پذیر: scheme سفارشی `clubhouse://` + Branch | **متوسط (Medium)** |
| ۴ | ۳۱ intent-filter با scheme `http://` در مانیفست | **کم (Low)** |
| ۵ | WebViewهای SDK شخص ثالث (JS enabled / JS bridge / file access) | **کم (Low)** |
| ۶ | کلیدهای سمت‌کاربر جاسازی‌شده در DEX | **اطلاعاتی (Info)** |

### یافته ۱ — نبود Certificate Pinning (Medium-High)
- کلاس OkHttp `CertificatePinner` در هر ۵ DEX حاضر است، اما **هیچ pin ثبت‌شده‌ای وجود ندارد**: صفر مورد رشته‌ی pin در قالب `sha256/<base64>` (تنها `sha256/` موجود یک توکن استایل Hyperview است، `classes2.dex` آفست 8402259). رشته‌های `getCertificatePinner`/`setCertificatePinner` صرفاً نام API هستند.
- پیاده‌سازی سفید‌لیست گواهی هم نیست: تنها استفاده از trust manager در کلاس `Lwi;` (classes2.dex) صرفاً wrapper استاندارد `X509TrustManagerExtensions.checkServerTrusted` است و هیچ مقایسه‌ای با گواهی انتظاری انجام نمی‌دهد.
- `networkSecurityConfig` هم شامل `<pin-set>` نیست (فایل کامل: `nsc_decoded.xml`).
- **اثر:** MITM با CA معتبر (نصب‌شده روی دستگاه) ترافیک API/realtime را رصد/دستکاری می‌کند.

### یافته ۲ — networkSecurityConfig ناقص (Medium)
`res/xml/network_security_config.xml` (ارزش resource `@7F17000A`) فقط شامل این است:
```xml
<network-security-config>
  <debug-overrides>
    <trust-anchors>
      <certificates src="system"/>
      <certificates src="user"/>
    </trust-anchors>
  </debug-overrides>
</network-security-config>
```
- `cleartextTrafficPermitted` **هیچ‌جا تنظیم نشده**؛ وقتی NSC حاضر باشد، پیش‌فرض `true` است (رفتار targetSdk≥28 فقط در غیاب NSC اعمال می‌شود). یعنی ترافیک HTTP رمز‌نشده در بیلد ریلیز مجاز است.
- `usesCleartextTraffic="true"` در مانیفست نیست (خوب)، اما با وجود NSC این ویژگی نادیده گرفته می‌شود و NSC حاکم است.
- `debug-overrides` به CA کاربر در حالت debug اعتماد می‌کند — بیلد ریلیز debuggable نیست، پس اثر عملی ندارد.
- از طرف دیگر، در ۵ DEX هیچ URL واقعی `http://` سرویس‌یافتنی نیست (فقط noise کتابخانه‌ای) — پس استفاده فعال از cleartext **احتمالاً نیست**، اما سیاست صریحاً آن را نمی‌بندد.

### یافته ۳ — دیپ‌لینک جعل‌پذیر (Medium)
- اکتیویتی اصلی `com.clubhouse.android.ui.ClubhouseActivity` با `exported="true"` و **۱۱۶ intent-filter** (شواهد: `manifest_decoded.xml`).
- **۱۵ فیلتر با scheme سفارشی `clubhouse://`** برای hostهای: `room`، `replay`، `house`، `explore`، `explore-houses`، `all_events`، `onboarding`، `settings`، `hyperview`، `yoti`، `twitter`، `instagram`، `native-redirect`، `auth-redirect`، `link-accounts`/`link-native-accounts`. هر اپی روی دستگاه می‌تواند `clubhouse://auth-redirect` یا `clubhouse://hyperview` را با پارامتر دلخواه بسازد — در نبود بازسازی کد (به‌دلیل DexGuard) توانستن تأیید پارامترها در سمت اپ UNVERIFIED است.
- **Branch:** فیلتر `android:autoVerify="true"` برای `https://clubhouse.app.link` (لینک/Branch دعوتنامه) + کلید `key_live_nk5cHBlBiqGQwtxgJzoFWmfmxqjZ8dPN` در `classes.dex`. autoVerify برای app.link تنها با تأیید Asset Links سمت دامنه معتبر می‌شود (بررسی سمت سرور خارج از محدوده). فیلترهای `clubhouse://` بدون autoVerifyاند و از هر اپی قابل فراخوانی‌اند.
- OAuth redirect receiver (`net.openid.appauth.RedirectUriReceiverActivity`, exported=true) callbackهای `clubhouse://twitter` و `clubhouse://instagram` را می‌پذیرد — در اندروید، هر اپی می‌تواند این scheme را intercept کند (سطح تهدید استاندارد custom-scheme OAuth).
-_receiverهای دیگر exported=true عمدتاً استاندارد SDKها هستند (FirebaseInstanceIdReceiver، DiagnosticsReceiver/ProfileInstallReceiver androidx) — ریسک پایین.

### یافته ۴ — scheme http در مانیفست (Low)
۳۱ intent-filter با `android:scheme="http"` (مثل `http://www.clubhouse.com/room/...`)، عمدتاً جفتِ فیلترهای https برای App Links. این‌ها فقط مالکیت URL را اعلام می‌کنند نه انتقال داده، ولی با یافته ۲ (سیاست cleartext باز) هم‌راستاست.

### یافته ۵ — WebView (Low)
فراخوانی‌های واقعی مکان‌یابی‌شده در بایت‌کد (کلاس فراخوان → API):
- `io.branch.referral.g` → `setJavaScriptEnabled` + `loadDataWithBaseURL` (همه در SDK Branch)
- `com.google.android.recaptcha.internal.zzcc` → `setJavaScriptEnabled` + `addJavascriptInterface`
- `com.stripe.android.connect.webview.StripeConnectWebView` → `setJavaScriptEnabled` + `addJavascriptInterface`
- `com.surveymonkey.surveymonkeyandroidsdk.SMFeedbackFragment` → `setAllowFileAccess` + `setJavaScriptEnabled` + `loadDataWithBaseURL`
- `rt`/`v0a` (obfuscated، Hyperview) → `loadDataWithBaseURL`
هیچ `setAllowUniversalAccessFromFileURLs` یافت نشد. `addJavascriptInterface`ها داخل SDKهای Google reCAPTCHA و Stripeاند (الگوی استاندارد خودشان)؛ اپ خودش bridge عمومی ثبت نکرده است — اما با obfuscation، وجود bridge در کد پنهان UNVERIFIED است.

### یافته ۶ — توکن‌ها و کلیدها (Info)
| توکن | محل | ارزیابی |
|---|---|---|
| `key_live_nk5cHBlBiqGQwtxgJzoFWmfmxqjZ8dPN` | classes.dex | Branch live key — عمومی سمت‌کاربر |
| `pk_live_51SnOrRQ6PE05PzmL...` + `pk_test_51Spe3wLy7ooN5XGB...` | classes3.dex | Stripe publishable key — عمومی |
| `pub-c-6878d382-5ae6-4494-9099-f930f938868b` | classes.dex | PubNub publish key — عمومی |
| `938de3e8055e42b281bb8c6f69c21f78` | classes.dex | Agora App ID (سازگار با شناسه شناخته‌شده کلابهاوس) — App ID محرمانه نیست؛ token RTC پیدا نشد (احتمالاً string-encrypt) |
| `6LcNAMYaAAAAAKDxm-jPPMrJvh_VTiWyWy4D9jp3` | classes.dex | reCAPTCHA site key — عمومی |
| Sentry DSN `https://18e5c1...6471@o325556.ingest.sentry.io/5714142` | manifest meta-data | در خود APK به‌صورت ردآکت‌شده/placeholder ذخیره شده (طول واقعی رشته همین است) — DSN کامل جاسازی نشده |
| Firebase/Google `AIza...`، `secret_`، `sk_live`، JWT (`eyJ...`) | — | **هیچ‌کدام یافت نشد** (احتمالاً DexGuard string-encryption یا فقط سرور-سمت) |

---

## ۳. کنترل‌هایی که سالم‌اند (نکات مثبت)

- `allowBackup="false"` ✔
- `debuggable` تنظیم نشده (false در ریلیز) ✔
- `extractNativeLibs="false"` ✔
- همه ContentProviderها exported=false (شامل FileProviderهای اپ) ✔
- `ChannelBroadcastReceiver` و `PushListenerService` exported=false ✔
- هیچ URL واقعی `http://` سرویس در DEXها (فقط noise) ✔
- signature stamp «com.android.stamp.source=https://play.google.com/store» — بیلد رسمی Play Store

## ۴. دسترسی‌های خطرناک‌نسبت (خارج از ۶ یافته، Info)

`READ_CALL_LOG` و `READ_PHONE_STATE` برای اپ چت صوتی غیرمنتظره‌اند و ارزش پیگیری دارند؛ `DETECT_SCREEN_RECORDING`/`DETECT_SCREEN_CAPTURE` حفاظتی‌اند. لیست کامل ۲۹ مجوز در گزارش بالا ثبت شد.

## ۵. پیشنهادهای اصلاحی

1. افزودن pin-set در NSC یا `CertificatePinner` با pinهای واقعی به ‌همراه پشتیبانی چرخش گواهی (یافته ۱، ۲).
2. `<base-config cleartextTrafficPermitted="false">` در NSC (یافته ۲).
3. اعتبارسنجی پارامترهای دیپ‌لینک `clubhouse://` (به‌خصوص `auth-redirect`، `native-redirect`، `hyperview`) در برابر ورودی از اپ‌های دیگر (یافته ۳).
4. حذف schemeهای `http://` از مانیفست (یافته ۴).
# گزارش اسکن امنیتی Clubdeck 2.6.5 (Electron)

**تاریخ:** 2026-12-25 · **نسخهٔ Electron:** 12.0.0 / Chromium 89.0.4389.69 (استخراج از `Clubdeck.exe`)
**منبع تحلیل:** نصاب `Clubdeck.Setup.2.6.5.exe` → `$PLUGINSDIR/app-64.7z` → `resources/app.asar`
**مسیرهای کاری:**
- باندل اصلی: `/root/rea3/clubdeck/app/resources/app.asar` (نصب‌شده در wine: `~/.wine64/.../Programs/Clubdeck`)
- کد استخراج‌شده: `/root/rea3/clubdeck/asar/` (main.prod.js ≈۱.۱۷MB + dist/renderer.prod.js)
- نسخهٔ دیکد‌شدهٔ جدول رشته‌ها: `/root/rea3/clubdeck/out/main.decoded.js` و `renderer.decoded.js` (۴۱,۸۳۵ رشته)
- کلیدها و روت‌ها: `/root/rea3/clubdeck/out/clubdeck_keys.txt` (۴ کلید) و `clubdeck_routes.txt` (۲۶۱ روت API)

باندل‌ها با javascript-obfuscator مخفی‌سازی شده‌اند؛ جدول رشته (`a0_0x397f` در main با آفست `0x187` و چرخش ۲۳۶مرحله‌ای تأییدشده با checksum `0x2a03e`، و `a0_0x4389` در renderer با آفست `0x122` و چرخش ۱۹۱مرحله‌ای checksum `0xd6c99`) به‌طور کامل دیکد شد و تمام شواهد زیر از کد دیکد‌شده استخراج شده است.

---

## ۱) پیکربندی webPreferences — شدت: بحرانی (Critical)

**شاهد (main.prod.js، سازندهٔ پنجرهٔ اصلی):**
```js
new BrowserWindow({
  'webPreferences': {
    'nodeIntegration': true,          // !0x0
    'enableRemoteModule': true,       // !0x0
    'webviewTag': true,               // !0x0
    'contextIsolation': false,        // !0x1
    'spellCheck': false,
    'zoomFactor': 0.75
  }
});
```
- `nodeIntegration: true` + `contextIsolation: false` → پردازهٔ رندرر دسترسی کامل به Node دارد (در renderer.decoded.js دقیقاً یک `require("electron")` دیده می‌شود؛ با nodeIntegration هر `require` در دسترس است).
- `enableRemoteModule: true` → رندرر می‌تواند از طریق remote به ماژول‌های main (fs, shell, …) دسترسی مستقیم داشته باشد.
- پارامتر `sandbox` تنظیم نشده — در Electron 12 پیش‌فرض بدون sandbox است (رشتهٔ 'sandbox' در باندل فقط در جدول رشته است، نه پیکربندی).
- **نتیجه:** هر تزریق اسکریپت (XSS) در رندرر = اجرای کد با دسترسی کامل Node در سطح کاربر (خواندن/نوشتن فایل، اجرای فرمان). محتوای ریموت (نام کاربران، پیام‌ها، embedها) در همین رندرر رندر می‌شود.

## ۲) بارگذاری محتوای ریموت در BrowserWindow — شدت: متوسط

**شاهد:** تنها `loadURL` پنجرهٔ اصلی محلی است:
```js
win["loadURL"]("file://"["concat"](__dirname,'/index.html'))
```
- هیچ `loadURL` ریموتی در main وجود ندارد (خوب). اما:
- `webviewTag: true` فعال است (سطح حملهٔ اضافی، حتی اگر tag در رندرر رندر مصرف مستقیم نداشته باشد).
- **بدون هندلر `will-navigate`** و **بدون `setWindowOpenHandler`** (صفر hit) — ناوبری پنجره محدود نشده.
- **`new-window` → openExternal بدون اعتبارسنجی scheme:**
```js
win['on']("new-window", function(e, url){ e['preventDefault'](); shell["openExternal"](url); });
```
هر URL هدف (شامل `file://` یا schemeهای دلخواه) بدون فیلتر به سیستم‌عامل سپرده می‌شود — شدت: متوسط/بالا بسته به سناریو.
- embed ریموت: iframe گیفی در رندرر (`allow="encrypted-media"`, `referrerPolicy="no-referrer-when-downgrade"`).

## ۳) IPCهای expose شده — شدت: بالا (در ترکیب با بند ۱)

- **۲۳۰+ کانال `ipcMain.handle`** با نام‌های عملیاتی کامل اکانت: `initClubhouse`, `requestMobileAuth`, `completeMobileAuth`, `logout`, `joinChannel`, `sendChannelMessage`, `sendChatMessage`, `block`/`unblock`, `followUser`, `createClub`/`deleteClub`, `addClubAdmin`, تمام عملیات Social Club، ریپلی (`saveReplay`, `downloadReplayAudio`, `getReplayChunk`), آپدیت (`checkForUpdate`) و … (فهرست کامل در شواهد جلسه؛ ~۲۳۰ کانال).
- چون contextIsolation خاموش است، هر اسکریپت تزریق‌شده در رندرر می‌تواند همهٔ این کانال‌ها را با هویت کاربر صدا بزند → کنترل کامل اکانت Clubhouse و اجرای عملیات مدیریتی هاوس.
- `allowRendererProcessReuse=false` و `app.setAppUserModelId("com.tenpercent.clubdeck")` نیز در main ثبت شده است.

## ۴) کلیدهای جاسازی‌شده در asar — شدت: بالا

| کلید | مقدار | محل |
|---|---|---|
| Agora App ID | `938de3e8055e42b281bb8c6f69c21f78` | main (کانفیگ پروفایل: `'agoraKey': "938de3e8055e42b281bb8c6f69c21f78"`) |
| Amplitude (سروری، `@amplitude/node`) | `37b8f15903f99f12e6167793e51386c7` | main: `require('@amplitude/node')["init"]("37b8f15903f99f12e6167793e51386c7")` |
| PubNub sub / pub | `sub-c-a4abea84-9ca3-11ea-8e71-f2b83ac9263d` / `pub-c-6878d382-5ae6-4494-9099-f930f938868b` (origin `https://clubhouse.pubnub.com`) | main کانفیگ پروفایل |
| Giphy API key | `omgKVj9HV95WdRo8pbPvznWw0UqLPbdf` | renderer: `new GiphyFetch("omgKVj9HV95WdRo8pbPvznWw0UqLPbdf")` |
- کلاینت‌های Agora/PubNub در `app.asar.unpacked/node_modules/agora-electron-sdk` باینری‌شان خارج asar است.
- با این کلیدها هر کسی می‌تواند telemetry جعلی Amplitude بفرستد، به PubNub کانکت شود (محدودیت‌ها به گرانت PAM سرور وابسته است) و Giphy را سوءاستفاده کند.

## ۵) ذخیرهٔ توکن روی دیسک — شدت: بحرانی

**شاهد (main.decoded.js):**
```js
profilePath = path.join(app.getPath("userData"), "profile.json");
...
profile["tokens"] = { 'access': ..., 'auth': ..., 'refresh': resp["refresh_token"] };
...
JSON.stringify(profile, null, 2) → fs.writeFileSync(profilePath, data, "utf8");   // بدون رمزنگاری
```
- در startup: `JSON.parse(readFileSync(profilePath))` → `token = tokens.auth`, `userId`, `deviceId`.
- **هر سه توکن (access/auth/refresh) plaintext در `%APPDATA%/Clubdeck/profile.json`** — بدون Keychain/DPAPI/Credman.
- رمزنگاری ncrypt-js فقط در یک نقطهٔ خاص استفاده شده و کلیدش هاردکد است:
```js
const NCrypt = require("ncrypt-js");
const c = new NCrypt("ncrypt-js");            // کلید secret = رشتهٔ لفظی "ncrypt-js"
const out = c.decrypt(data.version, "Something went wrong, please try again!");
```
- قبلاً در گزارش‌های قدیمی «electron-json-storage + ncrypt» ذکر شده بود؛ در نسخهٔ ۲.۶.۵ مسیر اصلی ذخیره، `writeFileSync` مستقیم روی `profile.json` است و `electron-json-storage` فقط require شده. حفاظت رمز عملاً صفر است.

## ۶) remote module — شدت: بالا

- `'enableRemoteModule': !0x0` در webPreferences (بند ۱). در Electron 12 این یعنی رندرر با `electron.remote` به آبجکت‌های main (از جمله `app`, `fs` از طریق ماژول‌ها) دسترسی دارد. ترکیب با XSS = RCE کامل.

## ۷) مکانیزم آپدیت — شدت: متوسط

**شاهد:**
- `resources/app-update.yml`:
```yaml
provider: generic
url: https://www.clubdeck.app/release/
updaterCacheDirName: clubdeck-updater
```
- electron-updater 4.6.1؛ در main علاوه بر autoUpdater، یک چک دستی axios انجام می‌شود:
```js
axios.get("https://www.clubdeck.app/release/version.json?v=" + Math.random())
```
- `checkSignature` جزو باندل است (مکانیزم داخلی updater)، اما در `app-update.yml` هیچ `publisherName` ثبت نشده → در ویندوز اعتبارسنجی امضای نصاب طبق پیکربندی انجام نمی‌شود؛ تنها اطمینان، HTTPS و امضای کد خود نصاب است.
- ارتقا: انتشار فایل آپدیت جعلی روی دامنه یا MITM شبکه (با نشستن روی کلاینت) + نبود pinning = نصب کد دلخواه. شدت: متوسط (وابسته به کنترل دامنه).

## ۸) افشای cookies/session — شدت: پایین

- احراز هویت با هدر توکن است، نه cookie: `headers["Authorization"] = "Token " + token` (+ `CH-DeviceId`, `CH-UserID`, `CH-AppVersion`, `CH-AppBuild`).
- `session.defaultSession` فقط برای بارگذاری extensionهای DevTools (React DevTools) استفاده شده؛ کوکی حساسی مدیریت نمی‌شود. ریسک اصلی افشا همان `profile.json` بند ۵ است.

## ۹) یافته‌های تکمیلی

- **Electron 12 / Chromium 89 (مارچ ۲۰۲۱)** — EOL؛ ده‌ها CVE شناخته‌شدهٔ Chromium بدون پچ. در ترکیب با nodeIntegration شدت کل را بالا می‌برد.
- **ضدMITM سمت کلاینت (ضدتحقیق):** با `get-ssl-certificate.get('clubhouseapi.com')` issuer گواهی چک و بین دو UA (`clubhouse/android` و CFNetwork iOS) سوییچ می‌شود؛ فقط کلاینت‌محور و دورزدنی.
- **Axios ^0.21.1** (قبل از فیکس CVE-2021-3749) — DoS با regex در followRedirects؛ شدت پایین.
- API base: `https://www.clubhouseapi.com/api` با ۲۶۱ روت (لیست: `clubdeck_routes.txt`)، timeout 60s روی کلاینت axios سروری.

## جدول خلاصهٔ شدت

| # | یافته | شدت |
|---|---|---|
| 1 | nodeIntegration=true + contextIsolation=false + sandbox خاموش | بحرانی |
| 5 | توکن‌های access/auth/refresh plaintext در profile.json | بحرانی |
| 3 | ۲۳۰+ کانال IPC از رندرر بدون ایزوله‌سازی | بالا |
| 6 | remote module فعال | بالا |
| 4 | کلیدهای Agora/Amplitude/PubNub/Giphy داخل asar | بالا |
| 2 | openExternal بدون فیلتر scheme + نبود will-navigate/setWindowOpenHandler | متوسط–بالا |
| 7 | آپدیت generic بدون publisherName (بدون pinning امضا در ویندوز) | متوسط |
| 9 | Electron 12 / Chromium 89 EOL | متوسط |
| 8 | افشای cookies/session | پایین |

**توصیه‌های کلیدی:** contextIsolation+preload و بستن remote؛ حذف nodeIntegration از رندرر؛ انتقال توکن‌ها به safeStorage/Keychain؛ فیلتر scheme در openExternal و setWindowOpenHandler؛ حذف کلیدهای ثابت از باندل؛ افزودن publisherName به app-update.yml و ارتقای Electron.
