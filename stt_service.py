#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""سرویس رونویسی (زیرنویس) ریپلی کلاب‌وب — فاز ۱ سرویس AI صوت به متن.

لولهٔ تولید: قطعههای HLS ریپلی → ffmpeg (WAV 16kHz مونو) →
موتور ASR انتخابی با env `STT_ENGINE=tinyasr|whisper` (پیشفرض whisper):
  - whisper: C1Tech/whisper_base_persian (74M، محلی CPU)
  - tinyasr: daemon GPL جدا (web/tinyasr-daemon/) با مدل فارسی Shenava Rizeh v1.5 —
    فالبک خودکار به whisper در نبود باینری/مدل یا خطای daemon؛ کش per-segment
    برچسب موتور دارد و قطعهٔ بینموتوری دوباره رونویسی میشود.
→ همترازی زمانی با
speaker_transitions.json سرور کلابهاوس (uid واقعی) → نام از get_profile.

قراردها:
  - صف سراسری تکپردازشی: در هر لحظه فقط یک ریپلی رونویسی میشود (قانون منابع).
  - کش دیسکی: stt-cache/<channel>/  — کلید پایدار کد کانال است نه uuid_key،
    چون uuid_key هر join_replay_channel تازه صادر میشود و کش با آن هرگز
    نمیخورد؛ uuid_keyهای دیدهشده در meta ثبت میشوند + bust مدل در نام فایل.
  - ریپلی بلندتر از ۲۰ دقیقه: ابتدا پیشنمایش ۵ دقیقهٔ اول؛ «رونویسی کامل»
    فقط با درخواست صریح کلاینت.
  - قطعهٔ بیصدا (انرژی بسیار کم) رونویسی نمیشود — متن جعلی whisper روی هوای
    مرده حذف میشود (شاهد: قطعههای ۰-۲ ریپلی M4GJ70gW).
  - اگر speaker_transitions در دسترس نبود، خطها فقط زمان + متن میگیرند —
    بدون نام جعلی (قانون صداقت).
"""
import json
import os
import re
import subprocess
import threading
import time
import urllib.request
from collections import deque

REPO = os.path.dirname(os.path.abspath(__file__))
CACHE_DIR = os.path.join(REPO, "stt-cache")
MODEL_ID = "C1Tech/whisper_base_persian"
MODEL_BUST = "c1tech-whisper-base-persian-v1"  # bust مدل — بخشی از کلید کش

# ── موتور ASR: سوییچ محیطی؛ فالبک خودکار به whisper در صورت نبود/خطای daemon ──
STT_ENGINE = os.environ.get("STT_ENGINE", "whisper").strip().lower()  # whisper | tinyasr
TINYASR_CLI = os.environ.get("TINYASR_CLI", os.path.join(REPO, "tinyasr-daemon/target/release/tinyasr-cli"))
TINYASR_MODEL = os.environ.get("TINYASR_MODEL", os.path.join(REPO, "tinyasr-daemon/models/shenava-rizeh-v1.5.tzf"))
TINYASR_VAD = os.environ.get("TINYASR_VAD", os.path.join(REPO, "tinyasr-daemon/models/silero_vad.onnx"))
TINYASR_BEAM = int(os.environ.get("TINYASR_BEAM", "4"))
ENGINE_NOTE = ""  # اگر فالبک در میانهٔ ران رخ داد، علتش برای status صادقانه ثبت میشود

_TINY = None          # پروسهٔ daemon tinyasr (تنبل)
_TINY_LOCK = threading.Lock()
PROXY = "http://127.0.0.1:3210"
LONG_MS = 20 * 60 * 1000          # آستانهٔ ریپلی بلند
PREVIEW_S = 5 * 60                # پیشنمایش: ۵ دقیقهٔ اول
SILENCE_DB = -50.0                # آستانهٔ قطعهٔ بیصدا
MAX_SEG_PER_JOB = 460             # سقف امانی قطعه در یک ران کامل

JOBS = {}          # channel → job dict (حافظهٔ زندهٔ صف)
LOCK = threading.Lock()
QUEUE = deque()
WORKER = None
_ASR = None        # pipeline تنبل
_ASR_LOCK = threading.Lock()
_ASR_MUTEX = threading.Lock()  # قفل مشترک CPU: پردازش ریپلی و چانک لایو همزمان نمیتوانند ASR را بگیرند


def _auth_headers(token, uid):
    return {"Content-Type": "application/json", "X-CH-Token": token or "", "X-CH-UID": uid or "<0>"}


def _http_json(url, headers=None, timeout=60):
    req = urllib.request.Request(url, headers=headers or {})
    return json.loads(urllib.request.urlopen(req, timeout=timeout).read().decode("utf-8", "replace"))


def _post_json(url, body, headers=None, timeout=60):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers=headers or {}, method="POST")
    return json.loads(urllib.request.urlopen(req, timeout=timeout).read().decode("utf-8", "replace"))


def _cache_dir(channel):
    return os.path.join(CACHE_DIR, re.sub(r"[^A-Za-z0-9_-]", "_", channel))


def _set(job, **kw):
    with LOCK:
        job.update(kw)
    _persist_meta(job)


def _persist_meta(job):
    try:
        d = _cache_dir(job["channel"])
        os.makedirs(d, exist_ok=True)
        meta = {k: job.get(k) for k in ("channel", "uuid_key", "dur_ms", "state", "done", "total",
                                        "full", "preview", "error", "spk_ok", "updated", "engine", "engine_note")}
        meta["updated"] = time.time()
        tmp = os.path.join(d, "meta.tmp")
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(meta, f, ensure_ascii=False)
        os.replace(tmp, os.path.join(d, "meta.json"))
    except Exception:
        pass


def status(channel):
    with LOCK:
        job = JOBS.get(channel)
        if job:
            j = {k: job.get(k) for k in ("channel", "state", "done", "total", "full", "preview",
                                         "error", "spk_ok", "dur_ms", "uuid_key")}
            j["queue_ahead"] = len([c for c in QUEUE if c != channel])
            return j
    # از کش دیسک: رونویسی قبلی همین کانال → آماده است حتی بعد از ریستارت سرور
    try:
        meta = json.load(open(os.path.join(_cache_dir(channel), "meta.json"), encoding="utf-8"))
        if meta.get("state") == "ready":
            return {"channel": channel, "state": "ready", "cached": True,
                    "preview": meta.get("preview", False), "full": meta.get("full", False),
                    "spk_ok": meta.get("spk_ok", False), "total": meta.get("total", 0), "queue_ahead": 0,
                    "engine": meta.get("engine", "whisper"), "engine_note": meta.get("engine_note", "")}
    except Exception:
        pass
    return {"channel": channel, "state": "none"}


def transcript(channel):
    d = _cache_dir(channel)
    segs = []
    try:
        names = sorted(f for f in os.listdir(d) if f.startswith("seg_") and f.endswith(".json"))
        for f in names:
            try:
                segs.append(json.load(open(os.path.join(d, f), encoding="utf-8")))
            except Exception:
                pass
        segs.sort(key=lambda s: s.get("start", 0))
    except Exception:
        pass
    meta = status(channel)
    ready = meta.get("state") == "ready" or (segs and (meta.get("state") in ("ready", "error", "none")))
    return {"channel": channel, "segments": segs, "preview": meta.get("preview", False),
            "full": meta.get("full", False), "spk_ok": meta.get("spk_ok", False), "state": meta.get("state")}


def enqueue(channel, token, uid, dur_ms, full):
    """درخواست رونویسی — اگر همان کانال آماده و کامل است دوباره تولید نمیشود."""
    inserted = False
    with LOCK:
        job = JOBS.get(channel)
        if job and job.get("state") not in ("error",):
            return {"channel": channel, "state": job.get("state"), "done": job.get("done", 0),
                    "total": job.get("total", 0), "full": job.get("full", False),
                    "preview": job.get("preview", False), "queue_ahead": len([c for c in QUEUE if c != channel])}
        # کش کامل: ران قبلی کامل بوده → کاری نکن
        try:
            meta = json.load(open(os.path.join(_cache_dir(channel), "meta.json"), encoding="utf-8"))
            cached_complete = meta.get("state") == "ready" and (meta.get("full") or not meta.get("preview"))
            if cached_complete and (not full or meta.get("full")):
                return {"channel": channel, "state": "ready", "cached": True,
                        "preview": meta.get("preview", False), "full": meta.get("full", False),
                        "spk_ok": meta.get("spk_ok", False), "total": meta.get("total", 0), "queue_ahead": 0}
        except Exception:
            pass
        job = {"channel": channel, "token": token, "uid": uid, "dur_ms": int(dur_ms or 0),
               "state": "queued", "done": 0, "total": 0, "full": bool(full),
               "preview": False, "error": "", "spk_ok": False, "uuid_key": "",
               "started": time.time()}
        JOBS[channel] = job
        if channel in QUEUE:
            QUEUE.remove(channel)
        QUEUE.append(channel)
        inserted = True
    if inserted:
        _kick_worker()  # بیرون از LOCK — وگرنه صف با قفل غیربازگشتی بنبست میکند
    return status(channel)


def _kick_worker():
    global WORKER
    if WORKER is None or not WORKER.is_alive():
        WORKER = threading.Thread(target=_worker, name="stt-worker", daemon=True)
        WORKER.start()


def _worker():
    while True:
        with LOCK:
            channel = QUEUE.popleft() if QUEUE else None
        if not channel:
            return
        job = JOBS.get(channel)
        if not job:
            continue
        try:
            _run_job(job)
        except Exception as e:
            _set(job, state="error", error="رونویسی ناتمام ماند — دوباره امتحان کن (" + type(e).__name__ + ")")


def _engine_active():
    """موتور درخواستی واقعاً قابل اجراست؟ tinyasr فقط با باینری + مدل موجود."""
    if STT_ENGINE == "tinyasr":
        return os.path.isfile(TINYASR_CLI) and os.path.isfile(TINYASR_MODEL) and os.path.isfile(TINYASR_VAD)
    return True


def _tinyasr_daemon():
    """daemon GPL جدا (subprocess، stdin/stdout JSON lines) — مرز لایسنس: aggregation."""
    global _TINY
    with _TINY_LOCK:
        if _TINY is not None and _TINY.poll() is not None:
            _TINY = None
        if _TINY is None:
            import subprocess as sp
            import threading as th
            _TINY = sp.Popen([TINYASR_CLI, "--model", TINYASR_MODEL, "--vad", TINYASR_VAD,
                              "--lang", "fa,en", "--beam", str(TINYASR_BEAM), "--daemon"],
                             stdin=sp.PIPE, stdout=sp.PIPE, stderr=sp.PIPE, text=True)
            _TINY._errbuf = []
            def _drain_err():
                try:
                    for ln in _TINY.stderr:
                        _TINY._errbuf.append(ln)
                        del _TINY._errbuf[:-8]
                except Exception:
                    pass
            th.Thread(target=_drain_err, name="tinyasr-errdrain", daemon=True).start()
        return _TINY


def _tinyasr_transcribe(wav_p):
    """قطعهٔ WAV 16k مونو → فهرست خطها با timestamp کلمهبها؛ None = خطا (فالبک whisper)."""
    try:
        d = _tinyasr_daemon()
        d.stdin.write(json.dumps({"op": "transcribe", "wav": wav_p}) + "\n")
        d.stdin.flush()
        line = d.stdout.readline()
        if not line:
            raise RuntimeError("daemon بسته شد")
        pieces = json.loads(line)
        if isinstance(pieces, dict):  # {"error":...}
            raise RuntimeError(str(pieces.get("error", "daemon error")))
        out = []
        for p in pieces:
            if not (p.get("text") or "").strip():
                continue
            ln = {"start": p.get("start", 0.0), "end": p.get("end", 0.0), "text": p["text"].strip()}
            if p.get("words"):  # زمان کلمهٔ بومی — برای زیرنویس دقیقتر
                ln["words"] = [{"text": w["text"], "start": w["start"], "end": w["end"]} for w in p["words"]]
            out.append(ln)
        return out
    except Exception as e:
        global ENGINE_NOTE
        detail = ""
        try:
            detail = "".join(getattr(_TINY, "_errbuf", [])[-4:])[:200]
        except Exception:
            pass
        ENGINE_NOTE = "tinyasr ناموفق → فالبک whisper (" + type(e).__name__ + (": " + detail if detail else "") + ")"
        return None


def _load_asr():
    global _ASR
    with _ASR_LOCK:
        if _ASR is None:
            import torch
            from transformers import pipeline
            torch.set_num_threads(2)
            _ASR = pipeline("automatic-speech-recognition", model=MODEL_ID)
        return _ASR


def _seg_paths(d, i):
    return os.path.join(d, f"pl_{i}.ts"), os.path.join(d, f"pl_{i}.wav"), os.path.join(d, f"seg_{i:04d}.json")


def _run_job(job):
    channel = job["channel"]
    _set(job, state="preparing", error="")
    # ۱) join_replay_channel با توکن درخواستدهنده → uuid_key + speaker_transitions
    jr = _post_json(PROXY + "/api/join_replay_channel",
                    {"channel": channel, "channel_id": channel, "reason": "listen"},
                    _auth_headers(job.get("token"), job.get("uid")))
    if jr.get("success") is False or not jr.get("audio_m3u8_url"):
        _set(job, state="error", error="بازپخش برای رونویسی در دسترس نشد — از لیست بازپخشها دوباره امتحان کن")
        return
    uuid_key = jr["audio_m3u8_url"].split("uuid_key=")[1].split("&")[0]
    spk_url = jr.get("primary_speaker_list_url") or ""
    _set(job, uuid_key=uuid_key, state="downloading")
    m3u8 = urllib.request.urlopen(PROXY + "/rp/" + uuid_key, timeout=60).read().decode("utf-8", "replace")
    lines = m3u8.splitlines()
    segs = [l.strip() for l in lines if l.startswith("/ra/")]
    exts = [float(x.split(":")[1].rstrip(",")) for x in lines if x.startswith("#EXTINF")]
    trans = []
    spk_ok = False
    if spk_url.startswith("https://replay-audio.clubhouseapi.com/"):
        try:
            trans = _http_json(spk_url).get("speaker_transitions", [])
            trans = sorted([t for t in trans if isinstance(t, list) and len(t) == 2])
            spk_ok = True
        except Exception:
            trans = []  # صادقانه: بدون نام، فقط زمان
    _set(job, spk_ok=spk_ok, total=len(segs))
    d = _cache_dir(channel)
    os.makedirs(d, exist_ok=True)
    # دامنهٔ قطعهها: پیشنمایش برای ریپلی بلند (۵ دقیقهٔ اول) مگر درخواست کامل
    limit_s = None if (job["full"] or job["dur_ms"] <= LONG_MS) else PREVIEW_S
    acc = 0.0
    idxs = []
    for i, e in enumerate(exts):
        if i >= len(segs) or i >= MAX_SEG_PER_JOB:
            break
        idxs.append(i)
        acc += e
        if limit_s is not None and acc >= limit_s:
            break
    # ۲) دانلود + ffmpeg + ASR قطعهبهقطعه (کش per-segment: ادامهٔ ران ناتمام ممکن)
    engine = STT_ENGINE if (STT_ENGINE == "tinyasr" and _engine_active()) else "whisper"
    global ENGINE_NOTE
    if STT_ENGINE == "tinyasr" and engine != "tinyasr":
        ENGINE_NOTE = "tinyasr در دسترس نیست (باینری/مدل) → whisper"
    names = {}
    wav_dir = d
    done = 0
    texts = []
    for i in idxs:
        ts_p, wav_p, seg_json = _seg_paths(wav_dir, i)
        seg = None
        if os.path.isfile(seg_json):
            try:
                seg = json.load(open(seg_json, encoding="utf-8"))
                # کش بینموتوری: قطعهٔ رونویسیشده با موتور دیگری دوباره رونویسی میشود
                if seg.get("engine", "whisper") != engine:
                    seg = None
            except Exception:
                seg = None
        if seg is None:
            if not os.path.isfile(wav_p):
                urllib.request.urlretrieve(PROXY + segs[i], ts_p)
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", ts_p, "-vn",
                                "-ac", "1", "-ar", "16000", wav_p], check=True)
            # گارد بیصدا: قطعهٔ مرده متن جعلی نمیگیرد
            vr = subprocess.run(["ffmpeg", "-i", wav_p, "-af", "volumedetect", "-f", "null", "-"],
                                capture_output=True, text=True)
            mvol = -99.0
            for ln in vr.stderr.splitlines():
                if "mean_volume" in ln:
                    mvol = float(ln.split(":")[1].replace("dB", "").strip())
            if mvol <= SILENCE_DB:
                seg = {"start": acc0(exts, i), "end": acc0(exts, i + 1), "text": "", "silent": True, "speaker": None, "engine": engine}
            elif engine == "tinyasr":
                pieces = _tinyasr_transcribe(wav_p)
                if pieces is not None:
                    base = acc0(exts, i)
                    lines = [{"start": base + p["start"], "end": base + p["end"], "text": _dehallu(p["text"]),
                              **({"words": [{"text": w["text"], "start": base + w["start"], "end": base + w["end"]}
                                            for w in p.get("words", [])]} if p.get("words") else {})}
                             for p in pieces]
                    lines = [x for x in lines if x["text"]]
                    _spk = _speaker_at(trans, base, job, names)
                    seg = {"start": base, "end": acc0(exts, i + 1),
                           "speaker": (_spk or {}).get("name") if isinstance(_spk, dict) else _spk,
                           "speaker_uid": (_spk or {}).get("uid") if isinstance(_spk, dict) else None,
                           "lines": lines, "engine": "tinyasr"}
                    seg["text"] = " ".join(x["text"] for x in lines)
                else:
                    engine = "whisper"  # فالبک صادقانه — ادامهٔ همین ران با whisper
            if engine == "whisper" and seg is None:
                asr = _load_asr()
                with _ASR_MUTEX:
                    r = asr(wav_p, return_timestamps=True, chunk_length_s=30, no_repeat_ngram_size=6)
                chunks = r.get("chunks") or [{"timestamp": [0, acc0(exts, i + 1) - acc0(exts, i)], "text": r.get("text", "")}]
                base = acc0(exts, i)
                lines = [{"start": base + (c["timestamp"][0] or 0),
                          "end": base + (c["timestamp"][1] or (c["timestamp"][0] or 0) + 5),
                          "text": _dehallu(c.get("text") or "")} for c in chunks]
                lines = [x for x in lines if x["text"]]
                _spk = _speaker_at(trans, base, job, names)
                seg = {"start": base, "end": acc0(exts, i + 1),
                       "speaker": (_spk or {}).get("name") if isinstance(_spk, dict) else _spk,
                       "speaker_uid": (_spk or {}).get("uid") if isinstance(_spk, dict) else None,
                       "lines": lines, "engine": "whisper"}
                seg["text"] = " ".join(x["text"] for x in lines)
            try:
                os.remove(ts_p)
            except Exception:
                pass
            tmp = seg_json + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(seg, f, ensure_ascii=False)
            os.replace(tmp, seg_json)
        done += 1
        _set(job, done=done, state="running")
    _set(job, state="ready", preview=(limit_s is not None and not job["full"]),
         full=bool(job["full"]), spk_ok=spk_ok, done=done, total=len(segs),
         engine=engine, engine_note=ENGINE_NOTE)


def acc0(exts, i):
    return sum(int(e * 1000) for e in exts[:max(0, i)])


def _dehallu(text):
    """گارد حلقهٔ تکرار whisper روی صدای مرده/نویزی/موسیقی — تکرار پیاپی
    یک کلمه یا چرخهٔ ۲-۳کلمهای یا کشش حرفی → حذف متن (بدون متن جعلی)."""
    t = (text or "").strip()
    if not t or len(t) < 3:
        return ""
    words = t.split()
    uniq = len(set(words))
    if len(words) >= 8 and uniq <= 3:
        return ""
    for n in (2, 3):
        grams = [tuple(words[i:i + n]) for i in range(len(words) - n + 1)]
        if len(grams) >= 6 and len(set(grams)) <= 3:
            return ""
    if re.search(r"(.)\1{5,}", t):
        return ""
    for w in words:
        if len(w) >= 16:
            return ""  # کلمهٔ کشیدهشدهٔ ساختگی روی نویز/موسیقی
    return t


def _speaker_at(trans, ms, job, names):
    """گویندهٔ غالب لحظهٔ ms — آخرین انتقال پیش از آن؛ نام از get_profile با کش."""
    if not trans:
        return None
    cur = None
    for off, uid in trans:
        if off <= ms:
            cur = uid
        else:
            break
    if cur is None:
        return None
    key = str(cur)
    if key not in names:
        try:
            p = _post_json(PROXY + "/api/get_profile", {"user_id": int(cur)},
                           _auth_headers(job.get("token"), job.get("uid"))).get("user_profile") or {}
            names[key] = p.get("name") or key
        except Exception:
            names[key] = None  # نام نشد (get_profile پرتلاش/429) — uid صادقانه میدهیم، کلاینت از کش محلی حل میکند
    return {"uid": key, "name": names[key]}
