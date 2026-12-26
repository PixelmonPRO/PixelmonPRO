import tempfile
import unittest
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from xml.etree import ElementTree

from signal_art import signal
from sky_clock import banner, refresh, scene

ROOT = Path(__file__).resolve().parents[1]


class FlightClockTest(unittest.TestCase):
    def test_moscow_clock_and_midnight_rollover(self) -> None:
        midnight = datetime(2026, 2, 28, 21, tzinfo=timezone.utc)
        self.assertEqual(scene(midnight - timedelta(seconds=1)), ("winter", "night"))
        for hour, name in [(0, "night"), (5, "dawn"), (9, "day"), (17, "sunset"), (21, "night")]:
            self.assertEqual(scene(midnight + timedelta(hours=hour)), ("spring", name))
        with self.assertRaises(ValueError):
            scene(datetime(2026, 3, 1))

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

    def test_stars_cover_all_dates_and_disc_covers_only_the_current_month(self) -> None:
        start = date(2024, 1, 1)
        for size in [0, 1, 16, 366]:
            days = {start + timedelta(days=i): 1 for i in range(size)}
            drawing = ElementTree.fromstring(signal(date(2024, 12, 1), days, dark=True))
            stars = drawing.findall(".//{*}g[@fill]")
            self.assertEqual(len(stars), size)
            self.assertEqual(len(drawing.findall(".//*[@stroke='#9afaf2']")), max(0, size - 335))
