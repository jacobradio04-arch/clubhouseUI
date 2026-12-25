#!/bin/bash
# قفل دیپلوی سراسری + شمارندهٔ مرکزی bust — استفاده: deploy.sh acquire | release | bust | deploy
set -e
ROOT=/root/ch-web-live
LOCK=$ROOT/.deploy-lock
PREV=$(cat $ROOT/.bust-counter)
case "$1" in
  acquire)
    if [ -f "$LOCK" ] && kill -0 "$(cat $LOCK | cut -d: -f1)" 2>/dev/null; then echo "LOCK-HELD: $(cat $LOCK)"; exit 1; fi
    if [ -f "$LOCK" ] && [ $(( $(date +%s) - $(stat -c %Y "$LOCK") )) -lt 600 ]; then echo "LOCK-FRESH: $(cat $LOCK)"; exit 1; fi
    echo "$$:$(date +%s)" > "$LOCK"; echo "LOCK-OK $$" ;;
  release) rm -f "$LOCK"; echo "UNLOCKED" ;;
  bust) echo $(( $PREV + 1 )) > $ROOT/.bust-counter; cat $ROOT/.bust-counter ;;
  deploy)
    cd "$ROOT"
    B=$(cat $ROOT/.bust-counter)
    # فیکس: هر invocation شمارنده را نو میخواند — PREV همیشه = B میشد و sed روی index.html بیاثر بود
    # (ریشهٔ bust مخلوط). نسخهٔ مستقل از عدد قبلی: هر ?v=<عدد> به bust فعلی میرود؛ polish.css مستثنا (v=2 پایدار).
    sed -i -E 's/\?v=[0-9]+/?v='"$B"'/g; s/(polish\.css\?v=)[0-9]+/\12/g' static/index.html
    for f in static/app.js static/app-room.js static/roommod.js static/session-keepalive.js; do
      sed -i "s/const CH_BUST = [0-9]*/const CH_BUST = $B/" $f
    done
    node --check static/app.js && node --check static/app-room.js
    python3 -m py_compile server.py
    NPD=$(grep -ho "pollDue(" static/*.js 2>/dev/null | wc -l); [ "$NPD" -ge 4 ] || { echo "❌ pollDue gating ×$NPD (<4) — دیپلوی متوقف (M5)"; rm -f "$LOCK"; exit 1; }
    python3 -c "import json;json.load(open('compat_registry.json'))" || { echo "❌ compat_registry.json نامعتبر"; rm -f "$LOCK"; exit 1; }
    PID=$(pgrep -f "python3 server.py" | head -1)
    [ -n "$PID" ] && kill "$PID" || true
    sleep 1
    CH_PORT=3210 CH_DOSSIER_TAP=${CH_DOSSIER_TAP:-1} setsid nohup python3 server.py > server_out.log 2>&1 &
    sleep 2
    curl -s -o /dev/null -w "deploy-bust-$B:%{http_code}\n" http://127.0.0.1:3210/
    rm -f "$LOCK" ;;
esac
