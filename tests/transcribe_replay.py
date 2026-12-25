#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""نمونهٔ کارکردی ترنسکرایب + تفکیک گویندهٔ ریپلی کلابوب.

بدنهٔ کار:
  ۱. join_replay_channel از طریق پراکسی کلابوب (۱۲۷.۰.۰.۱:۳۲۱۰) → uuid_key و
     primary_speaker_list_url (speaker_transitions.json امضاشدهٔ سرور — تفکیک
     گویندهٔ «بیدردسر» با شناسهٔ واقعی کاربر، بدون pyannote).
  ۲. دانلود N قطعهٔ MPEG-TS از پلیلیست HLS و استخراج صوت ۱۶kHz مونو با ffmpeg.
  ۳. ترنسکرایب با whisper-large-v3 روی Space رایگان HF (gradio_client، ناشناس؛
     اگر HF_TOKEN ست باشد whisper-large-v3-turbo روی hf-audio زده میشود).
  ۴. هم‌ترازی زمان متن با speaker_transitions و چاپ «SPEAKER/نام: متن» با زمان.

اجرا:
  python3 tests/transcribe_replay.py M4GJ70gW --start-chunk 100 --chunks 3
خروجی واقعی: tests/transcript-sample.md
"""
import argparse
import json
import os
import subprocess
import sys
import time
import urllib.request

PROXY = os.environ.get("CH_PROXY", "http://127.0.0.1:3210")
WORK = os.path.dirname(os.path.abspath(__file__)) + "/stt-sample"
TOKEN_PATHS = sorted(__import__("glob").glob("/root/reprobe/tok_*.json"))
# برای هم‌ترازی دمو: ساعت شروع قطعهٔ صفر برابر ۰ است (پلیلیست از ثانیهٔ صفر).


def tok():
    for p in TOKEN_PATHS:
        try:
            d = json.load(open(p))
            if d.get("auth_token"):
                return d["auth_token"], str(d.get("user_id", ""))
        except Exception:
            pass
    sys.exit("هیچ توکنی در /root/reprobe/tok_*.json نبود")


def api(ep, body):
    t, u = tok()
    req = urllib.request.Request(
        PROXY + "/api/" + ep,
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "X-CH-Token": t, "X-CH-UID": u},
    )
    return json.load(urllib.request.urlopen(req, timeout=60))


def get_profile(uid):
    try:
        p = api("get_profile", {"user_id": uid}).get("user_profile", {}) or {}
        return p.get("name") or str(uid)
    except Exception:
        return str(uid)


def transcribe(wav):
    from gradio_client import Client
    hf = os.environ.get("HF_TOKEN")
    if hf:  # مسیر turbo؛ ZeroGPU سهمیهٔ بیشتری با توکن رایگان میدهد
        c = Client("hf-audio/whisper-large-v3-turbo", hf_token=hf)
        return str(c.predict(wav, api_name="/predict"))
    # فالبک ناشناس (بدون توکن): Space CPU با whisper-large-v3
    c = Client("yufiofficial/whisper-large-v3")
    t0 = time.time()
    r = c.predict(wav, "transcribe", api_name="/predict")
    print(f"[whisper-large-v3 / CPU] {time.time()-t0:.0f}s", file=sys.stderr)
    return str(r)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("channel")
    ap.add_argument("--start-chunk", type=int, default=100)
    ap.add_argument("--chunks", type=int, default=3)
    a = ap.parse_args()
    os.makedirs(WORK, exist_ok=True)

    j = api("join_replay_channel", {"channel": a.channel, "channel_id": a.channel, "reason": "listen"})
    if not j.get("success"):
        sys.exit("join_replay_channel ناموفق: " + str(j)[:200])
    uuid = j["audio_m3u8_url"].split("uuid_key=")[1]
    sp_url = j.get("primary_speaker_list_url", "")
    topic = (j.get("source_channel") or {}).get("topic", "")

    pl = PROXY + "/rp/" + uuid
    m3u8 = urllib.request.urlopen(pl, timeout=60).read().decode()
    segs = [l.strip() for l in m3u8.splitlines() if l.startswith("/ra/")]
    print(f"پلیلیست: {len(segs)} قطعه", file=sys.stderr)

    ts_files = []
    for i in range(a.start_chunk, a.start_chunk + a.chunks):
        p = f"{WORK}/pl_{i}.ts"
        urllib.request.urlretrieve(PROXY + segs[i], p)
        ts_files.append(p)
    concat = f"{WORK}/run.ts"
    open(concat, "wb").write(b"".join(open(f, "rb").read() for f in ts_files))
    wav = f"{WORK}/run.wav"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", concat,
                    "-vn", "-ac", "1", "-ar", "16000", wav], check=True)

    text = transcribe(wav)

    # هم‌ترازی گوینده: پنجرهٔ زمانی قطعهها بر پایهٔ EXTINF پلیلیست
    start_s = sum(float(l.split(":")[1]) for l in m3u8.splitlines()
                  if l.startswith("#EXTINF") and segs and segs.index) if False else None
    exts = [float(x.split(":")[1].rstrip(",")) for x in m3u8.splitlines() if x.startswith("#EXTINF")]
    start_ms = sum(int(e * 1000) for e in exts[: a.start_chunk])
    end_ms = start_ms + sum(int(e * 1000) for e in exts[a.start_chunk: a.start_chunk + a.chunks])
    tr = json.loads(urllib.request.urlopen(sp_url, timeout=60).read()).get("speaker_transitions", [])
    tr = sorted(t for t in tr if t[0] <= end_ms)
    # گویندهٔ غالب پنجره = آخرین انتقال داخل بازه
    cur_uid = None
    for off, uid in sorted(tr):
        if start_ms - 2000 <= off <= end_ms:
            cur_uid = uid
    name = get_profile(cur_uid) if cur_uid else "ناشناس"

    mm, ss = divmod(start_ms // 1000, 60)
    hh, mm = divmod(mm, 60)
    out = {
        "channel": a.channel, "topic": topic,
        "chunk_range": f"{a.start_chunk}-{a.start_chunk + a.chunks - 1}",
        "start": f"{hh:02d}:{mm:02d}:{ss:02d}", "speaker_uid": cur_uid,
        "speaker_name": name, "text": text.strip(),
    }
    print(json.dumps(out, ensure_ascii=False, indent=2))
    print(f"\nSPEAKER/{name}: {text.strip()}")
    open(f"{WORK}/last_result.json", "w").write(json.dumps(out, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
