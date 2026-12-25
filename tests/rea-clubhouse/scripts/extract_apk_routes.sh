#!/usr/bin/env bash
# sweep اندپوینت‌ها و کلیدها از APK دکامپایل‌شده (jadx_out)
# usage: bash extract_apk_routes.sh /path/to/jadx_out [outdir]
set -e
SRC=$1; OUT=${2:-/tmp/rea3-apk}; mkdir -p "$OUT"
# ۱) sweep انوتیشن Retrofit (tq7=POST, yt4=GET)
grep -rhoE '@(tq7|yt4)\("[a-z0-9_/]+"\)' --include=*.java "$SRC" \
  | sed -E 's/@(tq7|yt4)\("([^"]+)"\)/\2 \1/' | sort -u > "$OUT/apk_all_routes.txt"
# ۲) کلیدهای SDK
grep -rhoE '"(pub-c-[0-9a-f-]+|sub-c-[0-9a-f-]+|[0-9a-f]{32}|AIza[A-Za-z0-9_-]+)"' --include=*.java "$SRC" \
  | tr -d '"' | grep -vE '^f[0-9a-f]{30}$' | sort -u > "$OUT/apk_keys.txt"
# ۳) هدرهای CH از string pool دکست (روی apk اصلی)
# unzip -p com.clubhouse.app.apk classes.dex | strings | grep -E '^CH-'
echo "routes: $(wc -l < "$OUT/apk_all_routes.txt")"
