# tinyasr-daemon — daemon جدأ GPL برای رونویسی فارسی (Shenava Rizeh v1.5)

پروسهٔ **مستقل GPL-3.0** که کلاب‌وب با subprocess صدا میزند (مرز لایسنس: aggregation —
کد سرور کلاب‌وب به tinyasr لینک نمیشود، پس آلودگی GPL ندارد).

- موتور: [tinyasr](https://github.com/dkaraush/tinyasr) (Rust، Zipformer RNN-T + Silero VAD)
  — vendored در `upstream/tinyasr` از کامیت `27a9038d667b49350b529dfcadb45c210f98be75`
- مدل فارسی: **Shenava Rizeh v1.5** (`fa,en`، Zipformer2 60M، فاینتیون ~۱۴۹ ساعت فارسی)
  — دانلود با SHA پینشده: `bash fetch_models.sh models`
  sha256: `e04254685527e8d8a708d0cfd2e0dc18d1a589a002e9beb898057c6904dfd78a`
  منبع: ریلیز رسمی `ampl0/goftar` → `models-v1` (هرگز از تلگرام)

## ساخت و اجرا

```bash
bash build.sh           # cargo build --release
bash fetch_models.sh models
./target/release/tinyasr-cli \
  --model models/shenava-rizeh-v1.5.tzf \
  --vad models/silero_vad.onnx --daemon
```

## پروتکل daemon (JSON lines روی stdin/stdout)

```json
{"op":"ping"}                                   → {"ok":true,"version":8}
{"op":"transcribe","wav":"/tmp/x.wav","lang":"fa,en","beam":4}
  → [{"text":"...","start":0.8,"end":15.5,"words":[{"text","start","end"},...]}]
```

ورودی: WAV 16kHz مونو (PCM16/float) — کلاب‌وب قبل از ارسال با ffmpeg تبدیل میکند.
هر خط خروجی یک «قطعهٔ» کامل با timestamp کلمهبها (برای زیرنویس دقیقتر از چانک whisper).

## اتصال به سرور

در `stt_service.py`: `STT_ENGINE=tinyasr` (فالبک خودکار whisper در صورت خطای daemon).
envهای مربوطه: `TINYASR_CLI` (مسیر باینری)، `TINYASR_MODEL`، `TINYASR_VAD`.

## بنچمارک مستقل

`/root/tinyasr-bench/` — روی صوت واقعی ریپلی: RTF، حافظهٔ اوج، WER نسبت به
مرجع faster-whisper large-v3. گزارش: `docs/rea/TINYASR-BENCH.md`.
