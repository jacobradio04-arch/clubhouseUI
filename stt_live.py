#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""فاز ۲ سرویس AI صوت به متن — زیرنویس زندهٔ اتاق لایو کلاب‌وب.

معماری:
  - کلاینت ترک صوتی آگورا هر گوینده را با MediaRecorder به چانک ۱۲ ثانیهای
    (webm/opus) میشکند و به POST /stt/live میفرستد — هر کاربر چانک جدا دارد
    پس تفکیک سخنران ذاتی و دقیق است؛ هیچ diarization لازم نیست.
  - هر چانک → ffmpeg (WAV 16kHz مونو) → چک انرژی (قطعهٔ بیصدا رد میشود،
    متن جعلی whisper روی هوای مرده تولید نمیشود) → همان مدل فارسی
    C1Tech/whisper_base_persian ریپلی (صف مشترک CPU) → خط متنی با uid و نام.
  - تاریخچهٔ کامل در حافظهٔ سرور تا پایان اتاق + append به دیسک
    stt-live/<channel>.jsonl (متن سبک است؛ بافر چانک خام بلافاصله آزاد میشود).
  - گارد منابع: صف مشترک با ریپلی تکپردازشی (قفل ASR مشترک)، سقف طول چانک،
    سقف صف؛ سرریز رد میشود نه انباشته.
"""
import base64
import json
import os
import re
import subprocess
import tempfile
import threading
import time
from collections import deque

import stt_service

REPO = os.path.dirname(os.path.abspath(__file__))
LIVE_DIR = os.path.join(REPO, "stt-live")
CHUNK_S = 12                     # طول چانک سمت کلاینت (ثانیه)
MAX_RAW_B = 3 * 1024 * 1024      # سقف چانک خام رمزگشاییشده (۱۲ثانیهٔ opus چند ده KB است)
SILENCE_DB = stt_service.SILENCE_DB
MAX_Q = 120                      # سقف صف پردازش — سرریز رد میشود
MAX_LINES = 20000                # سقف امانی خط در حافظهٔ هر اتاق (اتاق ۱۰ ساعته هم جا میشود)
IDLE_GC_S = 2 * 60 * 60          # اتاق بیکار ۲ ساعت = پایان یافته → حافظه آزاد

LIVE = {}          # channel → {"lines": [...], "last": ts, "pending": int, "dropped": int}
Q = deque()        # صف مشترک چانکهای لایو (سقف MAX_Q)
LOCK = threading.Lock()
WORKER = None


def _dir(channel):
    return os.path.join(LIVE_DIR, re.sub(r"[^A-Za-z0-9_-]", "_", channel or "x"))


def _gc_idle():
    now = time.time()
    for ch in list(LIVE.keys()):
        meta = LIVE.get(ch)
        if meta and now - meta.get("last", 0) > IDLE_GC_S:
            LIVE.pop(ch, None)


def submit(channel, uid, name, b64audio, fmt):
    """چانک خام لایو را رمزگشایی و به صف مشترک میگذارد؛ پاسخ فوری."""
    if not channel or not re.match(r"^[A-Za-z0-9_-]{4,64}$", channel):
        return {"success": False, "error_message": "کد اتاق نامعتبر است"}
    if not b64audio:
        return {"success": False, "error_message": "چانک صوتی خالی بود"}
    try:
        raw = base64.b64decode(b64audio, validate=False)
    except Exception:
        return {"success": False, "error_message": "چانک صوتی قابل رمزگشایی نبود"}
    if len(raw) < 600:
        return {"success": True, "queued": False, "reason": "tiny"}
    if len(raw) > MAX_RAW_B:
        return {"success": False, "error_message": "چانک صوتی بیش از سقف مجاز است"}
    with LOCK:
        _gc_idle()
        meta = LIVE.setdefault(channel, {"lines": [], "last": time.time(), "pending": 0, "dropped": 0})
        meta["last"] = time.time()
        if len(Q) >= MAX_Q:
            meta["dropped"] += 1
            return {"success": True, "queued": False, "reason": "صف پر است — این چانک رد شد"}
        fd, tmp = tempfile.mkstemp(prefix="cap_", suffix="." + (fmt or "webm"), dir="/tmp")
        with os.fdopen(fd, "wb") as f:
            f.write(raw)
        meta["pending"] += 1
        Q.append({"channel": channel, "uid": str(uid or ""), "name": (name or "").strip()[:80],
                  "tmp": tmp, "at": time.time()})
    _kick()
    return {"success": True, "queued": True, "queue_ahead": len(Q) - 1}


def lines(channel, since):
    """خطهای تازه از شاخص since به بعد + وضعیت صف — سبک و رشتناشده.

    ریکاوری: بعد از ریستارت سرور حافظه خالی است — تاریخچه از دیسک بازسازی
    میشود تا رفرش صفحه خطها را نگه دارد."""
    with LOCK:
        _gc_idle()
        meta = LIVE.get(channel)
        if not meta:
            disk = _disk_lines(channel)
            if disk:
                LIVE[channel] = {"lines": disk, "last": time.time(), "pending": 0, "dropped": 0}
                meta = LIVE[channel]
        if not meta:
            return {"channel": channel, "lines": [], "since": 0, "next": 0, "pending": 0}
        ls = meta["lines"]
        nxt = ls[-1]["i"] if ls else 0
        out = [l for l in ls if l["i"] > (since or 0)][-60:]
        return {"channel": channel, "lines": out, "since": nxt, "next": nxt,
                "pending": meta.get("pending", 0), "dropped": meta.get("dropped", 0)}


def end(channel):
    """پایان اتاق: حافظه آزاد شود (دیسک میماند برای سابقه)."""
    with LOCK:
        LIVE.pop(channel, None)
    return {"success": True}


def _kick():
    global WORKER
    if WORKER is None or not WORKER.is_alive():
        WORKER = threading.Thread(target=_worker, name="stt-live-worker", daemon=True)
        WORKER.start()


def _worker():
    while True:
        with LOCK:
            job = Q.popleft() if Q else None
        if not job:
            return
        try:
            _process(job)
        except Exception as e:
            meta = LIVE.get(job["channel"])
            if meta:
                meta["pending"] = max(0, meta.get("pending", 1) - 1)
                meta["last"] = time.time()
        finally:
            try:
                os.remove(job["tmp"])  # بافر چانک خام فوراً آزاد شود
            except Exception:
                pass


def _process(job):
    channel = job["channel"]
    meta = LIVE.get(channel)
    if meta is None:
        return  # اتاق پایان یافته — چانک بیصاحب دور ریخته شود
    wav_p = job["tmp"] + ".wav"
    try:
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", job["tmp"], "-vn",
                        "-ac", "1", "-ar", "16000", wav_p], check=True, capture_output=True)
        vr = subprocess.run(["ffmpeg", "-i", wav_p, "-af", "volumedetect", "-f", "null", "-"],
                            capture_output=True, text=True)
        mvol = -99.0
        for ln in vr.stderr.splitlines():
            if "mean_volume" in ln:
                mvol = float(ln.split(":")[1].replace("dB", "").strip())
        text = ""
        if mvol > SILENCE_DB:
            asr = stt_service._load_asr()
            with stt_service._ASR_MUTEX:
                # کیفیت متن: beam search ۳ + sampling خاموش — هزینهٔ CPU ×~۳ ولی چانک فقط ۱۲ ثانیه است
                r = asr(wav_p, return_timestamps=False, chunk_length_s=30, num_beams=3, do_sample=False)
            text = _clean_text(stt_service._dehallu(r.get("text") or ""))
        if text:
            with LOCK:
                m = LIVE.get(channel)
                if m is None:
                    return
                m["last"] = time.time()
                i = (m["lines"][-1]["i"] + 1) if m["lines"] else 1
                line = {"i": i, "uid": job["uid"], "name": job["name"], "t": time.time(), "text": text}
                m["lines"].append(line)
                if len(m["lines"]) > MAX_LINES:
                    del m["lines"][:len(m["lines"]) - MAX_LINES]
                m["pending"] = max(0, m.get("pending", 1) - 1)
            _append_disk(channel, line)
        else:
            with LOCK:
                m = LIVE.get(channel)
                if m:
                    m["last"] = time.time()
                    m["pending"] = max(0, m.get("pending", 1) - 1)
    finally:
        try:
            os.remove(wav_p)
        except Exception:
            pass


def _append_disk(channel, line):
    try:
        os.makedirs(_dir(channel), exist_ok=True)
        with open(os.path.join(_dir(channel), "live.jsonl"), "a", encoding="utf-8") as f:
            f.write(json.dumps(line, ensure_ascii=False) + "\n")
    except Exception:
        pass


def _clean_text(t):
    """پاکسازی تکرارهای حرفی/دوحرفی ساختگی (مثل «دندانانانان») پیش از ذخیره."""
    t = (t or "").strip()
    if not t:
        return ""
    t = re.sub(r"(.)\1{2,}", r"\1\1", t)        # کشش حرفی ≥۳ → حداکثر دو تا
    t = re.sub(r"(..)\1{2,}", r"\1", t)          # چرخهٔ دوحرفی تکراری («انانان») → یک بار
    t = re.sub(r"\s{2,}", " ", t)
    return t.strip()


def _disk_lines(channel):
    """بازیابی تاریخچه از دیسک — ریکاوری کامل بعد از ریستارت سرور."""
    out = []
    try:
        p = os.path.join(_dir(channel), "live.jsonl")
        if os.path.isfile(p):
            with open(p, encoding="utf-8") as f:
                for ln in f:
                    try:
                        out.append(json.loads(ln))
                    except Exception:
                        pass
    except Exception:
        pass
    return out[-MAX_LINES:]
