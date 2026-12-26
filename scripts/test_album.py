import json
import tempfile
import unittest
from datetime import date
from pathlib import Path
from xml.etree import ElementTree

import album
import update_profile as profile
from album_art import Edition, landscape, record


class CollectionTest(unittest.TestCase):
    def setUp(self) -> None:
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.root = Path(scratch.name)
        self.archive = self.root / "archive/calendar.json"
        self.archive.parent.mkdir()

    def test_rollover_preserves_departed_month_and_replaces_corrections(self) -> None:
        self.archive.write_text('{"2024-01":[[1,90]],"2024-02":[[18,10],[20,4]]}', encoding="utf-8")
        entries = album.collect(self.root, profile.months(date(2025, 1, 12)), {
            date(2024, 2, 18): 1, date(2025, 1, 2): 200, date(2024, 2, 29): 2,
        })
        self.assertEqual(len(entries), 13)
        self.assertEqual(entries[0].points, ((1, 90),))
        self.assertEqual(entries[1].points, ((18, 1), (29, 2)))
        self.assertEqual((entries[1].peak, entries[-1].peak), (90, 200))
        self.assertEqual(entries[2].points, ())

    def test_invalid_history_cannot_be_silently_replaced(self) -> None:
        for values in ([[1, 9], [1, 3]], [[30, 3]], [[1, True]], [[1, -1]]):
            raw = json.dumps({"2025-02": values})
            self.archive.write_text(raw, encoding="utf-8")
            with self.subTest(values=values), self.assertRaises(ValueError):
                album.collect(self.root, profile.months(date(2025, 4, 5)), {})
            self.assertEqual(self.archive.read_text(encoding="utf-8"), raw)

    def test_star_links_require_consecutive_days(self) -> None:
        for points, links in [(((1, 1), (2, 4), (3, 8)), 2), (((4, 1), (6, 8), (7, 4)), 1), ((), 0)]:
            edition = Edition(date(2026, 1, 1), points, 8)
            stars = ElementTree.fromstring(landscape(edition, night=True))
            rays = ElementTree.fromstring(record(edition))
            self.assertEqual(len(stars.findall(".//*[@stroke='#cefbff']")), links)
            self.assertEqual(len(rays.findall(".//*[@stroke='#81f2e3']")), len(points))

    def test_palette_choice_applies_only_to_the_selected_sleeve(self) -> None:
        frost = record(Edition(date(2026, 7, 1), (), 1, "frost"))
        summer = record(Edition(date(2026, 7, 1), (), 1))
        self.assertIn("#b0f9ff", frost)
        self.assertNotIn("#b0f9ff", summer)
        with self.assertRaises(ValueError):
            album.notes(date(2026, 7, 1), {"2026-07": {"palette": "missing"}})

    def test_master_balls_follow_the_sleeve_and_levels(self) -> None:
        source = (profile.ROOT / "assets/balls/master.svg").read_text(encoding="utf8")
        for count, expected in [(50, 0), (99, 0), (100, 1), (250, 2), (500, 3), (1000, 4), (9999, 4)]:
            item = Edition(date(2026, 3, 1), ((1, count),), count)
            svg = album.ring(item, source)
            self.assertEqual(svg.count('fill="#ffe299"'), expected)
            self.assertIn('stroke-dasharray="1 30"', svg)
            self.assertTrue(all(colour in svg for colour in item.colors))
            self.assertIn("Master Ball", ElementTree.fromstring(svg).find("{*}title").text)

    def test_actions_and_untrusted_notes(self) -> None:
        first = date(2026, 2, 1)
        entries = {"2026-02": {"note": '<img src="x">', "url": "https://soundcloud.com/artist/track",
                               "track": "Drum & bass"}}
        issue = Edition(first, (), 1)
        offline = album.landing(issue, entries, "", False)
        self.assertNotIn("github.io", offline)
        self.assertNotIn("<img", offline)
        self.assertIn("Drum &amp; bass", offline)
        enabled = album.landing(issue, entries, album.poll_link(42), True)
        self.assertIn("https://pixelmonpro.github.io/PixelmonPRO/", enabled)
        self.assertIn("/discussions/42", enabled)
        with self.assertRaises(ValueError):
            album.poll_link(True)
        entries["2026-02"]["url"] = "https://soundcloud.com.example.org/artist/track"
        with self.assertRaises(ValueError):
            album.notes(first, entries)
