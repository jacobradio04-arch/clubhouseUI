#!/usr/bin/env python3
"""dossier.py — کارنامهٔ کاربر (فایبل): آرشیو حضور/سخنرانی/میک/کامنت/ریپلی + API دوره‌ای.

قید صادقانهٔ طراحی: داده فقط از لحظهٔ استقرار این ماژول جمع میشود — هیچ گذشته‌ای نداریم.
جمعآوری با تپ شدن پراکسی server.py:
  - get_channel          → رَسترِ همهٔ کاربران اتاق: نقش (سخنران/مدیر/شنونده) + میکباز/بسته
  - get_channel_messages → آرشیو کامنتها (تایم + اتاق + متن)
  - get_profile_replay_feed → ریپلیهایی که در نمایهٔ کاربر دیده میشود (type=replay_seen)
  - درگاه web_listener (join/ping/leave) → شنیدن وبِ اتاقها
همهٔ نوشتنها روی یک فایل JSONL ضمیمهای (append-only) با قفل — سبک و کرشپذیر-امن.
"""
import json, os, re, time, threading, gzip, urllib.request as urllib_request, urllib.error as urllib_error

def _is_json(b):
    try:
        s = b[:200].lstrip() if isinstance(b, (bytes, bytearray)) else str(b)[:200].lstrip()
        return s[:1] in (b"{", b"[") if isinstance(s, bytes) else s[:1] in ("{", "[")
    except Exception:
        return False

BASE = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.environ.get("CH_DOSSIER_DIR", os.path.join(BASE, "dossier-data"))
EVENTS_PATH = os.path.join(DATA_DIR, "events.jsonl")
LOCK = threading.Lock()
BOOT_T = time.time()

# ── چرخش روزانهٔ JSONL + فشردهسازی: هر روزِ تازه، فایلِ روز قبل به events-YYYY-MM-DD.jsonl.gz می‌رود ──
_DAY = time.strftime("%Y-%m-%d", time.localtime())

def _rotate_locked():
    """بستن فایل روز قبل: gzip با نام روزِ mtime و حذف اصل. فقطافزودنی و کرشپذیر-امن."""
    try:
        if not os.path.exists(EVENTS_PATH) or os.path.getsize(EVENTS_PATH) == 0:
            return
        d = time.strftime("%Y-%m-%d", time.localtime(os.path.getmtime(EVENTS_PATH)))
        gz = os.path.join(DATA_DIR, "events-%s.jsonl.gz" % d)
        with open(EVENTS_PATH, "rb") as fi, gzip.open(gz + ".tmp", "wb") as fo:
            fo.write(fi.read())
        os.replace(gz + ".tmp", gz)  # اتمی: نسخهٔ ناقص هرگز جایش را نمی‌گیرد
        os.remove(EVENTS_PATH)
    except Exception:
        pass  # چرخش هرگز پراکسی را نمیشکند

def _maybe_rotate_locked():
    global _DAY
    d = time.strftime("%Y-%m-%d", time.localtime())
    try:
        mt_d = time.strftime("%Y-%m-%d", time.localtime(os.path.getmtime(EVENTS_PATH)))
    except OSError:
        mt_d = d
    if d != _DAY or mt_d != d:  # گذر از نیمهشب یا فایل ماندهٔ روز قبل
        _rotate_locked()
        _DAY = d

# حافظهٔ تفاوتگیری (فقط در RAM): roster هر اتاق + حالت آخر هر کاربر — restart فقط یک فاصلهٔ کوچک میسازد
_ROSTER = {}   # channel -> {uid: (role, muted)}
_LAST_SEEN = {}  # uid -> t
_MSG_DEDUPE = set()  # hash کامنتها
_MSG_LOCK = threading.Lock()

def _now(): return int(time.time())

def _append(rec):
    try:
        os.makedirs(DATA_DIR, exist_ok=True)
        with LOCK:
            _maybe_rotate_locked()
            with open(EVENTS_PATH, "a", encoding="utf-8") as f:
                f.write(json.dumps(rec, ensure_ascii=False, separators=(",", ":")) + "\n")
    except Exception:
        pass  # آرشیو هرگز پراکسی را نمیشکند

def _fmt_uid(v):
    s = str(v or "").strip()
    return s if re.match(r"^\d{1,20}$", s) else ""

def _role(u):
    return "moderator" if (u.get("is_moderator") or u.get("is_mod")) else ("speaker" if u.get("is_speaker") else "audience")

# ── تپ ۱: get_channel — تفاوت roster اتاق → رویدادهای join/leave/role/mic ──
def record_channel_snapshot(channel, users):
    ch = str(channel or "").strip()
    if not ch or not isinstance(users, list):
        return
    t = _now()
    cur = {}
    for u in users:
        uid = _fmt_uid((u or {}).get("user_id"))
        if not uid:
            continue
        role = _role(u)
        muted = bool(u.get("is_muted"))
        cur[uid] = (role, muted)
    with _MSG_LOCK:
        prev = _ROSTER.get(ch, {})
        for uid, st in cur.items():
            p = prev.get(uid)
            if p is None:
                _append({"t": t, "type": "join", "uid": uid, "ch": ch, "role": st[0], "muted": st[1]})
            else:
                if p[0] != st[0]:
                    _append({"t": t, "type": "role", "uid": uid, "ch": ch, "role": st[0], "muted": st[1]})
                elif p[1] != st[1]:
                    # میک فقط برای صحنه معنا دارد؛ با تغییر is_muted ثبت میشود
                    _append({"t": t, "type": "mic", "uid": uid, "ch": ch, "role": st[0], "muted": st[1]})
            _LAST_SEEN[uid] = t
        for uid, p in prev.items():
            if uid not in cur:
                _append({"t": t, "type": "leave", "uid": uid, "ch": ch, "role": p[0], "muted": p[1]})
        _ROSTER[ch] = cur

# ── تپ ۲: get_channel_messages — آرشیو کامنت ──
def record_messages(channel, messages):
    ch = str(channel or "").strip()
    if not ch or not isinstance(messages, list):
        return
    t = _now()
    out = []
    for m in messages:
        if not isinstance(m, dict):
            continue
        uid = _fmt_uid((m.get("user_id") if m.get("user_id") is not None else (m.get("user") or {}).get("user_id")))
        txt = str(m.get("text") or "")
        mt = m.get("time") or m.get("created_at") or 0
        try:
            mt = int(float(mt))
        except Exception:
            mt = t
        if not uid or not txt:
            continue
        h = hashlib.sha1(f"{ch}|{uid}|{txt}|{mt // 60}".encode()).hexdigest()
        with _MSG_LOCK:
            if h in _MSG_DEDUPE:
                continue
            _MSG_DEDUPE.add(h)
            if len(_MSG_DEDUPE) > 20000:
                for x in list(_MSG_DEDUPE)[:5000]:
                    _MSG_DEDUPE.discard(x)
        out.append({"t": mt or t, "type": "comment", "uid": uid, "ch": ch, "text": txt[:500]})
    for r in out:
        _append(r)

# ── تپ ۳: get_profile_replay_feed — ریپلیهای نمایهٔ کاربر (دیده‌شده در فید) ──
def record_replay_feed(viewer_uid, replays):
    vuid = _fmt_uid(viewer_uid)
    if not vuid or not isinstance(replays, list):
        return
    t = _now()
    day = t // 86400
    for o in replays:
        rp = (o or {}).get("replay") if isinstance((o or {}).get("replay"), dict) else (o or {})
        ch = str(rp.get("channel") or rp.get("uuid_key") or "").strip()
        if not ch:
            continue
        with _MSG_LOCK:
            if ("rs|%s|%s|%d" % (vuid, ch, day)) in _MSG_DEDUPE:
                continue
            _MSG_DEDUPE.add("rs|%s|%s|%d" % (vuid, ch, day))
        _append({"t": t, "type": "replay_seen", "uid": vuid, "ch": ch,
                 "rid": str(rp.get("uuid_key") or rp.get("replay_uuid_key") or "")[:64],
                 "title": str(rp.get("title") or rp.get("topic") or "")[:200],
                 "duration_ms": int(rp.get("duration_ms") or 0) if str(rp.get("duration_ms") or "").isdigit() else 0})

# ── تپ ۴: درگاه شنوندهٔ وب ──
def record_listen(route, uid_raw, channel):
    uid = _fmt_uid(uid_raw)
    ch = str(channel or "").strip()
    if not uid or not ch:
        return
    t = _now()
    if route in ("join", "ping"):
        _append({"t": t, "type": "listen", "uid": uid, "ch": ch})

# ── تپ ۵: get_discovery_feed — snapshot حضور اتاقهای عمومی (بدون uid؛ مکمل آرشیو) ──
def record_discovery_snapshot(channels):
    """از فید کشف: اتاقهای عمومیِ زنده + شمار حاضران. هر snapshot یک خط — بدون تغییر پاسخ."""
    if not isinstance(channels, list):
        return
    t = _now()
    out = []
    for c in channels:
        c = (c or {}).get("channel") if isinstance((c or {}).get("channel"), dict) else (c or {})
        if not isinstance(c, dict):
            continue
        ch = str(c.get("channel") or c.get("name") or "").strip()
        if not ch:
            continue
        n = c.get("num_all_users") or c.get("num_users") or c.get("num_listeners") or 0
        try:
            n = int(n)
        except Exception:
            n = 0
        out.append({"t": t, "type": "room_seen", "ch": ch[:64],
                    "count": n, "title": str(c.get("topic") or c.get("name") or "")[:200]})
    seen = set()
    for r in out:
        if r["ch"] in seen:
            continue
        seen.add(r["ch"])
        _append(r)

# ── تپ فعال: هر ۶۰ ثانیه یک فراخوان get_discovery_feed از خود سرور — گیت CH_DOSSIER_TAP ──
_TAP_STOP = threading.Event()

def _tap_token():
    tok = os.environ.get("CH_DOSSIER_TOKEN", "").strip()
    if tok:
        return tok
    try:
        with open(os.path.join(BASE, ".dossier-token"), encoding="utf-8") as f:
            return f.read().strip()
    except Exception:
        return ""

def _tap_once():
    """یک تپ از خود سرور (127.0.0.1) — از مسیر پراکسی با کش/backoff خودش میگذرد."""
    tok = _tap_token()
    uid = os.environ.get("CH_DOSSIER_UID", "").strip()
    if not tok:
        return "no-token"
    port = os.environ.get("CH_PORT", "3210")
    req = urllib_request.Request("http://127.0.0.1:%s/api/get_discovery_feed" % port,
                                 data=b'{"page":1,"page_size":20}', method="POST")
    req.add_header("Content-Type", "application/json")
    req.add_header("X-CH-Token", tok)
    if uid:
        req.add_header("X-CH-UID", uid)
    try:
        r = urllib_request.urlopen(req, timeout=30)
        raw = r.read(2_000_000)
        if r.status in (429, 403, 503):
            return "backoff"
        if _is_json(raw):
            j = json.loads(raw)
            if j.get("rate_limited"):
                return "backoff"
            chans = j.get("channels") or j.get("results") or []
            record_discovery_snapshot(chans)
            return "ok:%d" % len(chans)
        return "non-json"
    except urllib_error.HTTPError as e:
        if e.code in (429, 403, 503):
            return "backoff"
        return "http-%s" % e.code
    except Exception:
        return "err"

def start_tap():
    """حلقهٔ تپ — فقط با CH_DOSSIER_TAP=1 روشن میشود؛ 429/403/503 → توقف ۱۰ دقیقه."""
    if os.environ.get("CH_DOSSIER_TAP", "") != "1":
        return False
    def loop():
        while not _TAP_STOP.is_set():
            st = _tap_once()
            _TAP_STOP.wait(600 if st == "backoff" else 60)
    threading.Thread(target=loop, daemon=True, name="dossier-tap").start()
    return True

def _load_events():
    ev = []
    try:
        with open(EVENTS_PATH, encoding="utf-8") as f:
            for ln in f:
                ln = ln.strip()
                if not ln:
                    continue
                try:
                    ev.append(json.loads(ln))
                except Exception:
                    pass
    except FileNotFoundError:
        pass
    ev.sort(key=lambda r: r.get("t") or 0)
    return ev

def _interval_union(iv):
    """طول اجتماع بازهها به ثانیه — بازههای متداخل ادغام میشوند."""
    if not iv:
        return 0
    iv = sorted(iv)
    tot = 0
    cs, ce = iv[0]
    for s, e in iv[1:]:
        if s > ce:
            tot += ce - cs
            cs, ce = s, e
        else:
            ce = max(ce, e)
    return tot + (ce - cs)

def api(user_id, period="7"):
    """خروجی کارنامه: آمار دورهٔ انتخابی + تایم‌لاین + اتاقها + کامنتها + ریپلیها + وضعیت الان."""
    uid = _fmt_uid(user_id)
    if not uid:
        return {"success": False, "error_message": "شناسهٔ کاربر نامعتبر است"}
    ev = [e for e in _load_events() if e.get("uid") == uid]
    all_t = [e["t"] for e in ev]
    collecting_since = min(all_t) if all_t else BOOT_T
    # وضعیت الان: آخرین رویداد join/role/listen بدون leave متأخر در همان اتاق
    cur_room = None
    last_join = {}
    for e in ev:
        ch = e.get("ch") or ""
        ty = e.get("type")
        if ty in ("join", "role", "mic"):
            last_join[ch] = e
        elif ty == "leave":
            if last_join.get(ch) is not None and e["t"] >= last_join[ch]["t"]:
                last_join[ch] = None
        elif ty == "listen":
            if ch not in last_join or last_join[ch] is None:
                last_join[ch] = {"t": e["t"], "ch": ch, "type": "listen"}
    cur_room = next(({"channel": ch, "since": e["t"], "role": e.get("type") if e.get("type") == "listen" else e.get("role")}
                     for ch, e in sorted(((k, v) for k, v in last_join.items() if v), key=lambda kv: -(kv[1]["t"] or 0))), None)
    if cur_room:
        cur_room = dict(cur_room)

    if period != "all":
        try:
            days = {"1": 1, "7": 7, "30": 30}.get(str(period), 7)
        except Exception:
            days = 7
        cutoff = _now() - days * 86400
        ev = [e for e in ev if (e.get("t") or 0) >= cutoff]

    # ── آمار: آنلاین = اجتماع بازههای دیدارشده تا حداکثر فاصلهٔ ۵ دقیقه ──
    GAP = 300
    seen_t = sorted({e["t"] for e in ev if e.get("type") in ("join", "role", "mic", "leave", "listen")})
    iv_online = []
    if seen_t:
        s = p = seen_t[0]
        for x in seen_t[1:]:
            if x - p > GAP:
                iv_online.append((s, p + 60))
                s = x
            p = x
        iv_online.append((s, p + 60))
    online_s = _interval_union(iv_online)
    # استیج/میک: از رویدادهای state تا state بعدی در همان اتاق (leave میبندد)
    stage_iv, mic_iv = [], []
    open_state = {}  # ch -> (since, role, muted)
    for e in ev:
        ch = e.get("ch") or ""
        ty = e.get("type")
        st = open_state.get(ch)
        if ty in ("join", "role", "mic"):
            role = e.get("role") or "audience"
            muted = bool(e.get("muted"))
            if st and e["t"] > st[0]:
                if st[1] in ("speaker", "moderator"):
                    stage_iv.append((st[0], e["t"]))
                    if not st[2]:
                        mic_iv.append((st[0], e["t"]))
            open_state[ch] = (e["t"], role, muted)
        elif ty == "leave":
            if st and e["t"] > st[0] and st[1] in ("speaker", "moderator"):
                stage_iv.append((st[0], e["t"]))
                if not st[2]:
                    mic_iv.append((st[0], e["t"]))
            open_state.pop(ch, None)
        elif ty == "listen":
            # شنیدن وب آنلاین است ولی روی صحنه نیست — به آنلاین کمک میکند نه استیج
            pass
    if open_state:
        nowt = _now()
        for ch, st in open_state.items():
            if nowt > st[0] and st[1] in ("speaker", "moderator"):
                stage_iv.append((st[0], nowt))
                if not st[2]:
                    mic_iv.append((st[0], nowt))
    rooms = {}
    room_names = {}
    for e in ev:
        ch = e.get("ch") or ""
        r = rooms.setdefault(ch, {"channel": ch, "t_first": e["t"], "t_last": e["t"], "role": "audience", "visits": 0, "role_rank": 0})
        r["t_last"] = max(r["t_last"], e["t"])
        r["t_first"] = min(r["t_first"], e["t"])
        rank = {"moderator": 3, "speaker": 2}.get(e.get("role") or "", 0)
        if rank > r["role_rank"]:
            r["role_rank"], r["role"] = rank, e.get("role")
        if e.get("type") == "join":
            r["visits"] += 1
    rooms_list = sorted(rooms.values(), key=lambda r: -r["t_last"])
    comments = [e for e in ev if e.get("type") == "comment"]
    replays = [e for e in ev if e.get("type") == "replay_seen"]
    timeline = [e for e in ev if e.get("type") in ("join", "leave", "role", "mic", "listen")][-400:]
    return {
        "success": True,
        "collecting_since": collecting_since,
        "now": _now(),
        "period": period,
        "current_room": cur_room,
        "stats": {
            "online_seconds": online_s,
            "stage_seconds": _interval_union(stage_iv),
            "mic_seconds": _interval_union(mic_iv),
            "rooms_visited": len(rooms_list),
            "comments": len(comments),
            "replays_seen": len(replays),
        },
        "rooms": rooms_list,
        "comments": comments[-200:],
        "replays": replays[-100:],
        "timeline": timeline,
    }
