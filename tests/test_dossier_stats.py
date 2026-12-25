#!/usr/bin/env python3
"""صحت آمار آنلاین/استیج/میک با دادهٔ شبیهسازی‌شدهٔ چند روزه + چرخش JSONL.
دادهٔ سنتزی در CH_DOSSIER_DIR موقت — انبار واقعی دستنخورده میماند."""
import gzip, json, os, sys, tempfile, time, unittest

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BASE)

DAY = 86400
NOW = int(time.time())


class TestDossierStats(unittest.TestCase):
    def _mk(self, evs):
        d = tempfile.mkdtemp(prefix="dossier-test-")
        with open(os.path.join(d, "events.jsonl"), "w", encoding="utf-8") as f:
            for e in evs:
                f.write(json.dumps(e) + "\n")
        os.environ["CH_DOSSIER_DIR"] = d
        import importlib
        import dossier
        importlib.reload(dossier)
        return dossier

    def test_multiday(self):
        """سه روز حضور: روز۱ شنوندهٔ وب، روز۲ استیج با میک، روز۳ استیج میکبسته + کامنت."""
        t0 = NOW - 3 * DAY
        evs = [
            # روز ۱: شنیدن وب هر ۳۰۰ ثانیه طی ~۵۵ دقیقه → یک بازهٔ آنلاین پیوسته
            *[{"t": t0 + i * 300, "type": "listen", "uid": "777", "ch": "roomA"} for i in range(12)],
            # روز ۲: ورود شنونده → سخنران میکباز → میک بسته → خروج (رویدادها ≤۳۰۰ ثانیه فاصله)
            {"t": t0 + DAY, "type": "join", "uid": "777", "ch": "roomB", "role": "audience", "muted": True},
            {"t": t0 + DAY + 240, "type": "role", "uid": "777", "ch": "roomB", "role": "speaker", "muted": False},
            {"t": t0 + DAY + 480, "type": "mic", "uid": "777", "ch": "roomB", "role": "speaker", "muted": True},
            {"t": t0 + DAY + 720, "type": "leave", "uid": "777", "ch": "roomB", "role": "speaker", "muted": True},
            # روز ۳: سخنران میکباز که leave ندارد → تا الان باز است
            {"t": NOW - 2 * 3600, "type": "join", "uid": "777", "ch": "roomC", "role": "moderator", "muted": False},
            {"t": NOW - DAY, "type": "comment", "uid": "777", "ch": "roomC", "text": "سلام"},
        ]
        d = self._mk(evs)
        out = d.api("777", "all")
        s = out["stats"]
        self.assertTrue(out["success"])
        # آنلاین: (۳۳۰۰+۶۰) روز۱ + (۷۲۰+۶۰) روز۲ + ۶۰ روز۳ = ۴۲۰۰
        self.assertEqual(s["online_seconds"], 3360 + 780 + 60)
        # استیج: روز۲ از +۲۴۰ تا leave (+۷۲۰) = ۴۸۰ + روز۳ تا الان = ۷۲۰۰
        self.assertEqual(s["stage_seconds"], 480 + 7200)
        # میک باز: روز۲ فقط ۲۴۰ ثانیه + روز۳ = ۷۲۰۰
        self.assertEqual(s["mic_seconds"], 240 + 7200)
        self.assertEqual(s["comments"], 1)
        self.assertEqual(s["rooms_visited"], 3)
        # دورهٔ ۷ روزه همه را می‌گیرد؛ دورهٔ ۱ روزه فقط روز۳
        s1 = d.api("777", "1")["stats"]
        self.assertEqual(s1["rooms_visited"], 1)
        # وضعیت الان: اتاق roomC بدون leave
        self.assertEqual((out["current_room"] or {}).get("channel"), "roomC")

    def test_overlap_union(self):
        """بازههای متداخل دوبار شمرده نمیشوند (اجتماع)."""
        d = self._mk([
            {"t": NOW - 3600, "type": "join", "uid": "888", "ch": "r1", "role": "speaker", "muted": False},
            {"t": NOW - 2400, "type": "mic", "uid": "888", "ch": "r1", "role": "speaker", "muted": True},
            {"t": NOW - 1800, "type": "mic", "uid": "888", "ch": "r1", "role": "speaker", "muted": False},
            {"t": NOW - 900, "type": "leave", "uid": "888", "ch": "r1"},
        ])
        s = d.api("888", "1")["stats"]
        # استیج = 2700 (یک بازهٔ پیوسته، نه 3600+2700)
        self.assertEqual(s["stage_seconds"], 2700)
        # میک باز: (3600→2400)=1200 و (1800→900)=900 → 2100
        self.assertEqual(s["mic_seconds"], 2100)

    def test_rotation_gzip(self):
        """فایل روز قبل با mtime دیروز → در نخستین نوشتنِ امروز gzip میشود."""
        d = tempfile.mkdtemp(prefix="dossier-rot-")
        p = os.path.join(d, "events.jsonl")
        with open(p, "w", encoding="utf-8") as f:
            f.write(json.dumps({"t": NOW - DAY, "type": "listen", "uid": "999", "ch": "old"}) + "\n")
        yesterday = time.time() - DAY
        os.utime(p, (yesterday, yesterday))
        os.environ["CH_DOSSIER_DIR"] = d
        import importlib
        import dossier
        importlib.reload(dossier)
        dossier.record_listen("join", "999", "new")
        self.assertFalse(os.path.exists(p) and os.path.getsize(p) == 0)
        gz = os.path.join(d, "events-%s.jsonl.gz" % time.strftime("%Y-%m-%d", time.localtime(yesterday)))
        self.assertTrue(os.path.exists(gz))
        with gzip.open(gz, "rt", encoding="utf-8") as f:
            lines = [json.loads(x) for x in f if x.strip()]
        self.assertEqual(len(lines), 1)
        self.assertEqual(lines[0]["ch"], "old")
        # رکورد تازه در events.jsonl تازهٔ امروز است
        with open(os.path.join(d, "events.jsonl"), encoding="utf-8") as f:
            fresh = [json.loads(x) for x in f if x.strip()]
        self.assertEqual([r["ch"] for r in fresh], ["new"])

    def test_invalid_uid(self):
        d = self._mk([])
        self.assertFalse(d.api("abc;drop", "7")["success"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
