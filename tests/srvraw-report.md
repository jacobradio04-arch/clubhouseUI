# گزارش ریشهیابی SRV-RAW — get_channel_messages (پراب واقعی ۱۴۰۵/۰۹/۲۹)

## روش
پراب واقعی روی زنجیرهٔ production (تهران → تونل 127.0.0.1:3212 → relay اصلی 3210 → upstream clubhouseapi)
با توکن سالم، فاصلهٔ ≥۶۰s بین فراخوانیها و توقف ۱۰ دقیقه روی 429/403/503 — طبق قید مأموریت.
اسکریپتها: `tests/srvraw_probe_tehran.py` (روی تهران) و `tests/srvraw_probe.py` (مستقیم upstream).

## یافتههای upstream (پاسخ واقعی، نه حدس)
1. **شکل پارامتر**: `POST get_channel_messages` با بدنهٔ JSON `{"channel": "<کد>"}`
   → 400 `"Channel is required."` — upstream بدنهٔ JSON این endpoint را نمیخواند؛
   شکل درست همان `GET get_channel_messages?channel=<کد>` است که کلاینت الان استفاده میکند.
   یعنی ریشهٔ SRV-RAW شکل پارامتر نیست.
2. **علت واقعی «Invalid request.»**: برای اتاق پایان یافته / غیرعضو، upstream روی
   `get_channel?channel=xevQOQWd` (اتاق STT زندهٔ صبح) پاسخ
   `400 {"should_leave":true,"error_message":"Invalid request.","success":false}` میدهد.
   همین رشتهٔ خام «Invalid request.» در مسیر faSrvErr جایگزین نداشت → به SRV-RAW میافتاد.
3. **محدودیتها**: 503های موجی upstream این روزها واقعی است (لایهٔ ضد محدودیت relay
   با backoff 45s و پیام فارسی درست رفتار میکند). `get_discovery_feed` فقط POST است
   (GET → 405 Method not allowed) و فید کشف ساختار collection دارد نه فهرست اتاق زنده؛
   `get_channels` 404 میدهد (endpoint حذف شده).

## فیکس
- `faSrvErr` در app.js: `/invalid request/i` → «این اتاق تمام شده یا دیگر در دسترس نیست»
  (بهجای SRV-RAW خام + توست عمومی).
- شکل پارامتر کلاینت تغییری نکرد — GET querystring درست است؛ هرگز POST با بدنهٔ JSON نزنیم.

## قیدهای رعایتشده
فاصلهٔ ≥۶۰s بین پرابهای upstream؛ 429/403/503 → توقف ۱۰ دقیقه؛ idهای ماسک.
