import contextlib
import io
import re
import shutil
import subprocess
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path
from xml.etree import ElementTree

import update_profile as profile
from test_lake import all_lakes


def response(today, events):
    start = profile.months(today)[0]
    days = []
    for offset in range((today - start).days + 1):
        d = start + timedelta(days=offset)
        days.append({"date": d.isoformat(), "contributionCount": events.get(d, 0)})
    return {"data": {"user": {"contributionsCollection": {"commitContributionsByRepository": [], "contributionCalendar": {
        "totalContributions": sum(events.values()),
        "weeks": [{"contributionDays": days[i:i+7]} for i in range(0, len(days), 7)],
    }}}}}


class CalendarTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        shutil.copytree(profile.ROOT / "assets", self.root / "assets")
        for ext in ("png", "gif"):
            name = f"winter-day.{ext}"
            target = self.root / "assets/lake" / name
            if not target.exists():
                shutil.copyfile(all_lakes() / name, target)
        self.readme = self.root / "README.md"
        shutil.copyfile(profile.ROOT / "README.md", self.readme)
        self.guide = self.root / "ACTIVITY.md"
        shutil.copyfile(profile.ROOT / "ACTIVITY.md", self.guide)
        self.today = date(2024, 12, 31)

    def update(self, payload):
        with contextlib.redirect_stdout(io.StringIO()):
            profile.render(self.root, self.today, payload)

    def output(self):
        return [p.read_bytes() for p in (self.readme, self.guide, *sorted(self.root.glob("assets/*.svg")))]

    def test_calendar_boundaries(self):
        self.assertEqual(profile.months(date(2025, 1, 1))[0], date(2024, 2, 1))
        self.assertEqual(profile.months(date(2025, 2, 1))[-1], date(2025, 2, 1))
        self.assertIn("to=2024-02-29", profile.month_link(date(2024, 2, 1), 2, 1))

    def test_thresholds(self):
        cases = {0: "empty", 1: "poke", 4: "poke", 5: "great", 19: "great",
                 20: "ultra", 49: "ultra", 50: "master", 1000: "master"}
        for count, name in cases.items():
            self.assertEqual(profile.ball(count), name)

    def test_sparse_calendar_and_repeat(self):
        data = response(self.today, {date(2024, 1, 1): 1, date(2024, 2, 28): 48, date(2024, 2, 29): 2})
        source = (self.root / "assets/intro.gif").read_bytes()
        self.update(data)
        first = self.output()
        banner = (self.root / "assets/flight.gif").read_bytes()
        poster = (self.root / "assets/flight-still.png").read_bytes()
        self.assertNotEqual(source, banner)
        self.update(data)
        self.assertEqual(first, self.output())
        self.assertEqual(banner, (self.root / "assets/flight.gif").read_bytes())
        self.assertEqual(poster, (self.root / "assets/flight-still.png").read_bytes())
        self.assertEqual(source, (self.root / "assets/intro.gif").read_bytes())
        text = self.readme.read_text(encoding="utf-8")
        self.assertIn('src="./assets/sky/winter-day.gif"', text)
        self.assertIn('srcset="./assets/sky/winter-day.png"', text)
        self.assertIn("51 contributions · 3 active days", text)
        self.assertIn("January 2024 · 1 contribution · 1 active day\"", text)
        balls = re.findall(r'src="./(archive/\d{4}/\d{2}-ball.svg)"', text)
        self.assertEqual(len(balls), 12)
        icons = [(self.root / path).read_text(encoding="utf-8") for path in balls]
        self.assertIn("Poké Ball · January 2024", icons[0])
        self.assertIn("Master Ball · February 2024", icons[1])
        self.assertIn('stroke-dasharray="2 27"', icons[1])
        self.assertTrue(all("stroke-dasharray" not in icon for icon in icons[2:]))
        self.assertEqual(text.count("tab=overview"), 12)
        self.assertIn("[Feb 2024]", first[1].decode())
        self.assertIn("to=2024-02-29) | 50 | 2 |", first[1].decode())
        for svg in first[2:]:
            self.assertEqual(len(ElementTree.fromstring(svg).find(".//*[@id='activity']")), 3)
            self.assertNotRegex(svg, br"<(?:script|animate|text)\b|@keyframes")

    def test_zero_and_leap_year_capacity(self):
        self.update(response(self.today, {}))
        self.assertEqual((self.root / "assets/intro.gif").read_bytes(),
                         (self.root / "assets/flight.gif").read_bytes())
        balls = list(self.root.glob("archive/2024/*-ball.svg"))
        self.assertEqual(len(balls), 12)
        for path in balls:
            self.assertNotIn("stroke-dasharray", path.read_text(encoding="utf-8"))
        self.update(response(self.today, {self.today - timedelta(days=n): 3 for n in range(366)}))
        for svg in self.output()[2:]:
            group = ElementTree.fromstring(svg).find(".//*[@id='activity']")
            self.assertEqual(len({node.get("transform") for node in group}), 366)

    def test_scales_follow_dates_instead_of_api_order(self):
        days = {date(2025, 1, 3): 22, date(2025, 1, 2): 7, date(2025, 1, 1): 1, date(2024, 12, 31): 0}
        marks = profile.scales(days)
        self.assertEqual(marks, profile.scales(dict(reversed(days.items()))))
        self.assertEqual(re.findall(r'fill="(#[a-f0-9]+)"', marks), ["#f2fbff", "#b4fff1", "#fff3a9"])
        self.assertNotIn("<use", profile.scales({}))

    def test_static_scenes_and_linked_icons(self):
        for svg in self.root.joinpath("assets").rglob("*.svg"):
            text = svg.read_text(encoding="utf-8")
            self.assertNotRegex(text, r"crispEdges|<image\b|<animate|<script|@keyframes|<text\b")
            root = ElementTree.fromstring(text)
            identifiers = {node.get("id") for node in root.iter() if node.get("id")}
            for link in re.findall(r'(?:href="|url\()#([\w-]+)', text):
                self.assertIn(link, identifiers)

    def test_reject_partial_or_broken_response(self):
        original = self.output()
        for failure in ("error", "missing", "duplicate", "mismatch", "negative", "boolean", "outside"):
            data = response(self.today, {})
            table = data["data"]["user"]["contributionsCollection"]["contributionCalendar"]
            days = table["weeks"][0]["contributionDays"]
            if failure == "error":
                data["errors"] = [{"message": "partial"}]
            elif failure == "missing":
                days.pop()
            elif failure == "duplicate":
                days[0] = days[1]
            elif failure == "mismatch":
                table["totalContributions"] = 1
            elif failure == "outside":
                days[0]["date"] = "2023-01-01"
            else:
                days[0]["contributionCount"] = -1 if failure == "negative" else False
            with self.subTest(failure=failure), self.assertRaises(ValueError):
                self.update(data)
            self.assertEqual(original, self.output())

    def test_damaged_template_keeps_other_files(self):
        self.readme.write_text("Custom README", encoding="utf-8")
        original = self.output()
        with self.assertRaises(ValueError):
            self.update(response(self.today, {}))
        self.assertEqual(self.output(), original)

    def test_damaged_animation_keeps_last_snapshot(self):
        original = self.output()
        assets = self.root / "assets"
        (assets / "intro.gif").write_bytes(b"broken GIF")
        banner = (assets / "flight.gif").read_bytes()
        poster = (assets / "flight-still.png").read_bytes()
        with self.assertRaises(subprocess.CalledProcessError):
            self.update(response(self.today, {self.today: 1}))
        self.assertEqual(original, self.output())
        self.assertEqual(banner, (assets / "flight.gif").read_bytes())
        self.assertEqual(poster, (assets / "flight-still.png").read_bytes())

    def test_damaged_second_image_does_not_update_first(self):
        (self.root / "assets/sunrise.svg").write_text("<svg/>", encoding="utf-8")
        original = self.output()
        with self.assertRaises(ValueError):
            self.update(response(self.today, {}))
        self.assertEqual(self.output(), original)

    def test_rollover_and_singular_labels(self):
        self.today = date(2025, 1, 1)
        self.update(response(self.today, {self.today: 1}))
        text = self.readme.read_text(encoding="utf-8")
        self.assertIn("Feb 2024 – Jan 2025", text)
        self.assertIn("1 contribution · 1 active day", text)
        self.assertNotIn("from=2024-01-01", text)
        self.assertEqual(text.count("from=2025-01-01"), 1)
