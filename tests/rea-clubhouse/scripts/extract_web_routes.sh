#!/usr/bin/env bash
# استخراج مسیرهای وب رسمی clubhouse.com/home از باندل‌های Next.js
# usage: bash extract_web_routes.sh [outdir]
set -e
OUT=${1:-/tmp/rea3-web}; mkdir -p "$OUT"; cd "$OUT"
UA="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126 Safari/537.36"
curl -sL -A "$UA" -o home.html https://clubhouse.com/home
for f in $(grep -oE '/_next/[^"]+\.js' home.html | sort -u); do
  curl -sL -A "$UA" -o "$(basename $f)" "https://clubhouse.com$f"
done
grep -ohE '"/(api|web_api)/[a-z_0-9/]+"' *.js | tr -d '"' | sort -u > web_api_routes.txt
# کلیدها
grep -ohE 'pub-c-[0-9a-f-]+|sub-c-[0-9a-f-]+|agora:\{key:"[^"]+"\}|recaptchaSiteKey:"[^"]+"' *.js | sort -u > web_keys.txt
echo "routes: $(wc -l < web_api_routes.txt)"
