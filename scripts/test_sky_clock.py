import json
import re
import tempfile
import unittest
from collections import Counter
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from xml.etree import ElementTree

from clusters import clusters
from lake_data import snapshot
from signal_art import signal
from sky_clock import banner, refresh, scene

ROOT = Path(__file__).resolve().parents[1]


class FlightClockTest(unittest.TestCase):
    def test_profile_clock_and_midnight_rollover(self) -> None:
        midnight = datetime(2026, 2, 28, 21, tzinfo=timezone.utc)
        self.assertEqual(scene(midnight - timedelta(seconds=1)), ("winter", "night"))
        for hour, name in [(0, "night"), (5, "dawn"), (9, "day"), (17, "sunset"), (21, "night")]:
            self.assertEqual(scene(midnight + timedelta(hours=hour)), ("spring", name))
        with self.assertRaises(ValueError):
            scene(datetime(2026, 3, 1))

    def test_light_schedule_survives_a_missed_run_at_each_transition(self) -> None:
        workflow = (ROOT / ".github/workflows/profile.yml").read_text(encoding="utf-8")
        light = workflow.split("  light:", 1)[1].split("  update:", 1)[0]
        cron = re.search(r"github\.event\.schedule == '([^']+)'", light)[1]
        self.assertIn(f'- cron: "{cron}"', workflow)
        self.assertIn(f"github.event.schedule != '{cron}'", workflow)
        minute_field, hour_field, *days = cron.split()
        self.assertEqual(days, ["*", "*", "*"])
        minutes = sorted(map(int, minute_field.split(",")))
        hours = range(24) if hour_field == "*" else sorted(map(int, hour_field.split(",")))
        start = datetime(2026, 12, 28, tzinfo=timezone.utc)
        body = banner(ROOT, (ROOT / "README.md").read_text(encoding="utf-8"), start)
        changes = []
        for hour in hours:
            for minute in minutes:
                if hour in (2, 6, 14, 18) and minute == minutes[0]:
                    continue
                at = start + timedelta(hours=hour, minutes=minute)
                updated = banner(ROOT, body, at)
                if updated != body:
                    changes.append(scene(at)[1])
                    body = updated
        self.assertEqual(changes, ["dawn", "day", "sunset", "night"])

    def test_every_slot_has_matching_motion_and_still_and_keeps_calendar(self) -> None:
        body = (ROOT / "README.md").read_text(encoding="utf-8")
        for month, season in [(12, "winter"), (3, "spring"), (6, "summer"), (9, "autumn")]:
            for hour, phase in [(2, "dawn"), (6, "day"), (14, "sunset"), (18, "night")]:
                instant = datetime(2026, month, 1, hour, 17, tzinfo=timezone.utc)
                updated = banner(ROOT, body, instant)
                name = f"./assets/sky/{season}-{phase}"
                self.assertIn(f'src="{name}.gif"', updated)
                self.assertIn(f'srcset="{name}.png"', updated)
                self.assertEqual(updated.partition("</picture>")[2], body.partition("</picture>")[2])
                self.assertEqual(banner(ROOT, updated, instant), updated)

    def test_missing_poster_leaves_the_published_pair_in_place(self) -> None:
        with tempfile.TemporaryDirectory() as work:
            root = Path(work)
            path = root / "README.md"
            source = (ROOT / "README.md").read_bytes()
            path.write_bytes(source)
            folder = root / "assets/sky"
            folder.mkdir(parents=True)
            (folder / "winter-night.gif").write_bytes(b"GIF89a")
            with self.assertRaises(FileNotFoundError):
                refresh(root, datetime(2026, 1, 1, 20, tzinfo=timezone.utc))
            self.assertEqual(source, path.read_bytes())

    def test_stars_and_lake_share_groups_without_losing_dates(self) -> None:
        start = date(2024, 1, 1)
        period = [date(2024, m, 1) for m in range(1, 13)]
        for size, expected in [(0, 0), (1, 1), (5, 5), (6, 3), (16, 3), (366, 24)]:
            days = {start + timedelta(days=i): 1 + i % 17 for i in range(size)}
            bands = clusters(days)
            self.assertEqual(bands, clusters(dict(reversed(list(days.items())))))
            groups = [group for month in bands.values() for group in month]
            self.assertEqual([point for g in groups for point in g], sorted(days.items()))
            self.assertEqual(len(groups), expected)
            data = json.loads(snapshot(period, days, Counter(days)))
            for first, month in zip(period, data["months"]):
                ends = month.get("ends", [d for d, _, _ in month["points"]])
                self.assertEqual(ends, [g[-1][0].day for g in bands.get(first, [])])
                self.assertTrue(all(day.month == first.month for g in bands.get(first, []) for day, _ in g))
            for dark in (True, False):
                drawing = ElementTree.fromstring(signal(period[-1], days, dark=dark))
                stars = drawing.findall(".//{*}g[@fill]")
                self.assertEqual(len(stars), expected)
                labels = [g.find("{*}title").text for g in stars]
                self.assertCountEqual(labels, [", ".join(f"{day} ({n})" for day, n in g) for g in groups])
                self.assertEqual(len(drawing.findall(".//*[@stroke='#9afaf2']")), max(0, size - 335))

    def test_close_dates_merge_first_and_bright_days_keep_their_colour(self) -> None:
        days = {date(2026, 1, d): n for d, n in [(1, 2), (2, 18), (14, 3), (15, 3), (28, 90), (29, 1)]}
        groups = clusters(days)[date(2026, 1, 1)]
        self.assertEqual([[day.day for day, _ in g] for g in groups], [[1, 2], [14, 15], [28, 29]])
        drawing = ElementTree.fromstring(signal(date(2026, 1, 1), days, dark=True))
        self.assertCountEqual([g.get("fill") for g in drawing.findall(".//{*}g[@fill]")],
                              ["#92deda", "#cbdafb", "#ffd394"])

    def test_current_density_keeps_isolated_dates_and_caps_growth(self) -> None:
        days = {date(2026, m, d): 1 for m in range(1, 13) for d in (2, 18)}
        self.assertTrue(all(len(g) == 1 for month in clusters(days).values() for g in month))
        days[date(2026, 12, 19)] = 1000
        bands = clusters(days)
        self.assertEqual(len(bands), 12)
        self.assertEqual(sum(map(len, bands.values())), 24)
        self.assertEqual(sum(n for month in bands.values() for g in month for _, n in g), 1024)
