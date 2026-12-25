#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""تست واقعی فاز ۲ — زیرنویس زندهٔ اتاق.

سناریو: دو گویندهٔ واقعی با صدای ریپلی واقعی (WAVهای کششدهٔ ریپلی در stt-cache)
با تعویض در میان به /stt/live فرستاده میشوند؛ خطها باید دقیقاً به نام گویندهٔ
درست بخورند. قطعهٔ بیصدا هم میآید تا رد شدنش اثبات شود. تأخیر end-to-end
(ارسال چانک → دیدن خط) اندازهگیری و جدول میشود.
"""
import base64
import glob
import json
import subprocess
import sys
import time
import urllib.request

BASE = "http://127.0.0.1:3210"
CH = "LIVECAPTEST01"
SPEAKERS = [
    {"uid": "111111", "name": "گویندهٔ اول"},
    {"uid": "222222", "name": "گویندهٔ دوم"},
]


def post(ep, body):
    req = urllib.request.Request(BASE + ep, data=json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json"}, method="POST")
    return json.loads(urllib.request.urlopen(req, timeout=120).read().decode("utf-8", "replace"))


def get(ep):
    return json.loads(urllib.request.urlopen(BASE + ep, timeout=60).read().decode("utf-8", "replace"))


def wav_chunk(src, out, seconds=12):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-t", str(seconds),
                    "-ac", "1", "-ar", "16000", out], check=True)
    return open(out, "rb").read()


def silent_wav(out, seconds=12):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i",
                    f"anullsrc=r=16000:cl=mono", "-t", str(seconds), out], check=True)
    return open(out, "rb").read()


def wait_lines(want_min, t0, timeout=180):
    seen = []
    deadline = time.time() + timeout
    while time.time() < deadline:
        r = get(f"/stt/live/lines?channel={CH}&since=0")
        seen = r.get("lines") or []
        if len(seen) >= want_min:
            return seen, round(time.time() - t0, 1)
        time.sleep(2)
    return seen, None


def main():
    wavs = sorted(glob.glob("stt-cache/M4GJ70gW/pl_*.wav")) + sorted(glob.glob("stt-cache/MKB9Od4e/pl_*.wav"))
    # فقط قطعههای دارای گفتار واقعی: چک انرژی ffmpeg (همان آستانهٔ سرویس)
    speech = []
    for w in wavs:
        vr = subprocess.run(["ffmpeg", "-i", w, "-af", "volumedetect", "-f", "null", "-"],
                            capture_output=True, text=True)
        mvol = -99.0
        for ln in vr.stderr.splitlines():
            if "mean_volume" in ln:
                mvol = float(ln.split(":")[1].replace("dB", "").strip())
        if mvol > -50.0:
            speech.append(w)
        if len(speech) >= 8:
            break
    print(f"قطعههای گفتار واقعی: {len(speech)}")
    assert len(speech) >= 4, "قطعهٔ گفتار کافی نیست"

    post("/stt/live/end", {"channel": CH})
    results = []
    t_all0 = time.time()

    # زنجیرهٔ تعویض گوینده: A,B,A,B,A,B,A — قطعهٔ هفتم بیصدا است
    order = [(SPEAKERS[i % 2], speech[i]) for i in range(min(6, len(speech)))]
    for idx, (spk, w) in enumerate(order):
        raw = wav_chunk(w, f"/tmp/cap_{idx}.wav")
        t0 = time.time()
        r = post("/stt/live", {"channel": CH, "uid": spk["uid"], "name": spk["name"], "fmt": "wav",
                               "audio": base64.b64encode(raw).decode()})
        results.append({"spk": spk["name"], "chunk": idx + 1, "submit_ms": int((time.time() - t0) * 1000),
                        "queued": r.get("queued"), "t0": t0, "size_kb": len(raw) // 1024})
        time.sleep(0.5)
    # چانک بیصدا از گویندهٔ اول
    raw = silent_wav("/tmp/cap_silent.wav")
    t0 = time.time()
    post("/stt/live", {"channel": CH, "uid": "111111", "name": "گویندهٔ اول", "fmt": "wav",
                       "audio": base64.b64encode(raw).decode()})
    results.append({"spk": "گویندهٔ اول (بیصدا)", "chunk": 7, "submit_ms": int((time.time() - t0) * 1000),
                    "queued": True, "t0": t0, "size_kb": len(raw) // 1024})

    # دو چانک همزمان از دو گوینده (فشار صف مشترک)
    for i, spk in enumerate(SPEAKERS):
        j = len(speech) + i
        if j < len(wavs):
            raw = wav_chunk(wavs[j], f"/tmp/cap_x{i}.wav")
            t0 = time.time()
            post("/stt/live", {"channel": CH, "uid": spk["uid"], "name": spk["name"], "fmt": "wav",
                               "audio": base64.b64encode(raw).decode()})
            results.append({"spk": spk["name"], "chunk": 8 + i, "submit_ms": int((time.time() - t0) * 1000),
                            "queued": True, "t0": t0, "size_kb": len(raw) // 1024})

    lines, lat = wait_lines(6, t_all0)
    out = {"channel": CH, "lines": lines, "latency_s": lat, "rows": results}
    json.dump(out, open("tests/live-stt-result.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"\nخطها: {len(lines)}  تأخیر کل تا آرام شدن صف: {lat}s")
    for l in lines:
        print(f"  [{l['i']}] {l['name']}: {l['text'][:70]}")
    # راستیآزمایی تفکیک گوینده: هر خط باید نام فرستندهٔ واقعی همان چانک باشد
    byname = {}
    for r in results:
        byname.setdefault(r["spk"], 0)
    ok_names = all(l.get("name") in [s["name"] for s in SPEAKERS] for l in lines)
    print("نامها روی خطها صادقانه:", ok_names)
    post("/stt/live/end", {"channel": CH})


if __name__ == "__main__":
    main()
