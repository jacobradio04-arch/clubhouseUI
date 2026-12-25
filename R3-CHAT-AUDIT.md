# R3 — چت و تعامل اتاق — جدول نقص → رفع (مقایسه با اپ رسمی)

تاریخ: ۱۴۰۵/۱۲/۱۸ · گِیت: snap16b · bust فعلی: 1798100930 (صعودی، همخوان در index.html و CH_BUST)

## جدول نقص → رفع → اسکرین
| # | نقص در مقایسه با اپ رسمی | رفع | اسکرین قبل/بعد |
|---|---|---|---|
| ۱ | دکمهٔ دست بلندکردن پس از بالا بردن هیچ حالت بصری نداشت — اپ رسمی دکمهٔ حالتدار (طلایی/پررنگ) میدهد | کلاس `.rd-hand-up` (رنگ #FF9500 + پسزمینهٔ طلایی) روی `#b-hand` بعد از become_speaker موفق؛ و `aria-pressed` | بعد: shots/r3_hand_raised.png |
| ۲ | موقعیت در صف دستها نشان داده نمیشد (اپ رسمی «تو نفر n هستی» میدهد) | بعد از raise موفق، `get_handraise_queue` خوانده میشود و موقعیت واقعی از دادهٔ سرور در تُست فارسی میآید — بدون عدد جعلی | همان تُست در shots/r3_hand_raised.png |
| ۳ | دست خود کاربر در «دستهای بالا» مثل بقیه رندر میشد با دکمهٔ «دعوت به صحنه» برای خودش | ردیف `card.hand-mine` با متن «دست تو بالاست، منتظر دعوت مدیر» — بدون دکمهٔ بیمعنا | shots/r3_hand_queue.png |
| ۴ | صف دستها فقط در لحظهٔ ورود بارگذاری میشد — زنده نبود | تازهسازی صف هر ۹ ثانیه در تایمر کامنتهای زنده (pollDue «hands»؛ تب پسزمینه صفر) | shots/r3_hand_queue.png |
| ۵ | شیت ریاکشن در داک وجود نداشت — واکنش فقط از ردیف جدا در فید | دکمهٔ `#b-react` در داک اتاق + شیت `rd-sheet` با گرید ایموجی فقط از `emoji_reaction_options` واقعی سرور؛ اگر نبود fetch از get_channel؛ اگر هیچ نبود پیام صادق «واکنش در این اتاق فعال نیست» | shots/r3_reaction_sheet.png |
| ۶ | فید کامنت هنگام گشت به بالا، پیام تازه را بیخبر میراند | قرص «جدید ↓» (`.lc-new`) — ظاهر میشود وقتی کاربر >۱۲۰px از ته فید است یا پیام تازه میرسد و ته نیست؛ لمس = پرش به ته؛ خوداسکرول پایین فقط وقتی کاربر خودش ته است (قفل هوشمند محفوظ) | shots/r3_new_pill.png و shots/r3_bottom_lock.png |
| ۷ | تکرار تعریف `roomReactionSheet` توسط دو ایجنت موازی | dedupe: یک تعریف واحد (نسخهٔ rd-sheet + fetch گزینهها)؛ CSS اضافهٔ `.rx-sheet-*` حذف شد | — |

## صادقانگی
- ایموجیهای شیت فقط از `emoji_reaction_options` سرور — فهرست هاردکد ممنوع.
- موقعیت صف دست فقط از `get_handraise_queue` واقعی؛ اگر کاربر در صف نبود عدد نمیآید.
- هیچ endpoint تازهٔ mutate استفاده نشد؛ اثبات کامل هدلس با موک router (صفر تماس به upstream).

## گیتها
- node --check: app-room.js ✓ app.js ✓
- tests/verify_r3_chat.py: **21/21 سبز، exit 0** — صفر pageerror در کل گردش (raise دست → شیت ریاکشن → ارسال → قرص جدید → پرش به ته)
- regress-all.py: **14/14 سبز، exit 0**
- اسکرینها (۸): shots/r3_chat_feed.png، r3_dock.png، r3_reaction_sheet.png، r3_float_reaction.png، r3_hand_raised.png، r3_hand_queue.png، r3_new_pill.png، r3_bottom_lock.png
- بکاپها: /root/clubweb-study/backups/app-room.js.20261218-chat.bak و style.css.20261218-chat.bak
- فایلهای تغییر: static/app-room.js (دست حالتدار، صف دست زنده، ردیف «دست تو»، دکمهٔ واکنش داک، قرص «جدید»، شیت ریاکشن)، static/style.css (بلوک R3: lc-new، rd-hand-up، hand-mine)، static/app.js (مانیفست چانک + roomReactionSheet)، tests/verify_r3_chat.py (جدید)

## نکتهٔ موک
تُست انگلیسی «no poll» در اسکرینها از پیام خطای موک خود اسکریپت آزمون است، نه دادهٔ تولید؛ در regress گیت «صفر پیام فنی انگلیسی در توستها» سبز است.
