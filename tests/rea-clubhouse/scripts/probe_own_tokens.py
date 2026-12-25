#!/usr/bin/env python3
"""پراب فقط-خواندنی /me با توکن‌های خودمان — بدون لوپ، بدون mutating.
قانون: فقط توکن‌های /root/reprobe/tok_*.json؛ فاصلهٔ بین پراب‌ها."""
import json, glob, time, urllib.request, sys

def probe(f):
    d = json.load(open(f))
    req = urllib.request.Request('https://www.clubhouseapi.com/api/me', data=b'{}', method='POST')
    for k, v in [
        ('Authorization', 'Token ' + d['auth_token']),
        ('CH-UserID', str(d['user_id'])),
        ('CH-DeviceId', '11111111-1111-4111-8111-111111111111'),
        ('CH-AppVersion', '0.1.8'), ('CH-AppBuild', '2576'),
        ('CH-Locale', 'en_US'), ('CH-Languages', 'en-US;q=1'),
        ('User-Agent', 'clubhouse/android'), ('Content-Type', 'application/json')]:
        req.add_header(k, v)
    try:
        r = urllib.request.urlopen(req, timeout=20)
        b = json.loads(r.read())
        return f"{f}: HTTP {r.status} user_id={b.get('user_profile', {}).get('user_id')}"
    except Exception as e:
        code = getattr(e, 'code', None)
        kind = {503: '503=IP-throttle (توکن نامعلوم، نه باطل)'}.get(code, str(e)[:80])
        return f"{f}: HTTP {code} {kind}"

if __name__ == '__main__':
    files = sorted(glob.glob(sys.argv[1] if len(sys.argv) > 1 else '/root/reprobe/tok_*.json'))
    for f in files:
        print(probe(f)); time.sleep(3)
