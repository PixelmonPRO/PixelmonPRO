import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from datetime import date, datetime, timezone
from functools import cache
from pathlib import Path

import lake_data
from sky_clock import needs_lake, pair, refresh


@cache
def all_lakes() -> Path:
    root = Path(__file__).resolve().parents[1]
    subprocess.run(["node", "scripts/motion/lake.mjs", "--all"], cwd=root, check=True, timeout=360)
    return root / ".cache/lake"


def group(visibility: str, n: int, more: bool = False) -> dict:
    return {"repository": {"visibility": visibility}, "contributions": {
        "pageInfo": {"hasNextPage": more},
        "nodes": [{"occurredAt": "2026-04-17T00:00:00Z", "commitCount": n}]}}


class LakeTest(unittest.TestCase):
    def test_only_public_commits_are_summed_across_repositories(self) -> None:
        groups = [group("PRIVATE", 6), group("PUBLIC", 4), group("INTERNAL", 7), group("PUBLIC", 2)]
        days = {date(2026, 4, 17): 21}
        totals = lake_data.public_commits({"commitContributionsByRepository": groups}, days)
        data = json.loads(lake_data.snapshot([date(2026, 4, 1)], days, totals))
        self.assertEqual(data, {"months": [{"key": "2026-04", "size": 30, "points": [[17, 21, 6]]}]})

    def test_incomplete_or_contradictory_counts_are_rejected(self) -> None:
        for entry in (group("PUBLIC", 0), group("PUBLIC", True), group("PUBLIC", 6), group("PUBLIC", 3, True)):
            with self.subTest(entry=entry), self.assertRaises(ValueError):
                lake_data.public_commits({"commitContributionsByRepository": [entry]}, {date(2026, 4, 17): 4})

    def test_a_truncated_window_is_split_without_overlapping_days(self) -> None:
        visited = []

        def page(first, last):
            visited.append((first.day, last.day))
            groups = [group("PUBLIC", 1, (last-first).days >= 2)]
            return {"data": {"user": {"contributionsCollection": {"commitContributionsByRepository": groups}}}}

        first, end = date(2026, 2, 1), date(2026, 2, 5)
        groups = lake_data.complete_groups(page(first, end), first, end, page)
        self.assertEqual(len(groups), 3)
        self.assertEqual(visited, [(1, 5), (1, 3), (1, 2), (3, 3), (4, 5)])

    def test_lake_and_sky_always_use_the_same_slot(self) -> None:
        source = Path(__file__).resolve().parents[1]
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        root = Path(work.name)
        shutil.copytree(source / "assets/sky", root / "assets/sky", ignore=shutil.ignore_patterns("*.mp4"))
        shutil.copytree(all_lakes(), root / "assets/lake")
        document = (source / "README.md").read_text(encoding="utf-8")
        for month, season in ((1, "winter"), (4, "spring"), (7, "summer"), (10, "autumn")):
            for hour, phase in ((2, "dawn"), (6, "day"), (14, "sunset"), (18, "night")):
                now = datetime(2026, month, 10, hour, 17, tzinfo=timezone.utc)
                document = pair(root, document, now)
                for directory in ("sky", "lake"):
                    for ext in ("png", "gif"):
                        self.assertEqual(document.count(f"assets/{directory}/{season}-{phase}.{ext}"), 1)

    def test_published_season_is_complete_and_matches_the_manifest(self) -> None:
        root = Path(__file__).resolve().parents[1]
        folder = root / "assets/lake"
        files = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))["files"]
        self.assertEqual(len(files), 8)
        self.assertEqual(set(files), {p.name for p in folder.glob("*-*.*") if not p.name.startswith("visit-now.")})
        starts = [datetime(2026, month, 1, tzinfo=timezone.utc) for month in (3, 6, 9, 12)]
        self.assertEqual(sum(not needs_lake(root, at) for at in starts), 1)
        for name, expected in files.items():
            self.assertEqual(hashlib.sha256((folder / name).read_bytes()).hexdigest(), expected)

    def test_failed_season_switch_retains_the_previous_lake(self) -> None:
        source = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as work:
            root = Path(work)
            shutil.copytree(source / "scripts", root / "scripts")
            shutil.copytree(source / "site/templates", root / "site/templates")
            shutil.copytree(source / "assets/lake", root / "assets/lake")
            (root / "archive").mkdir()
            shutil.copyfile(source / "archive/lake.json", root / "archive/lake.json")
            old = (source / "README.md").read_text(encoding="utf-8")
            broken = old.replace('href="./FLIGHT.md"', 'href="./missing.md"')
            (root / "README.md").write_text(broken, encoding="utf-8")
            folder = root / "assets/lake"
            target = "summer" if (folder / "spring-night.png").exists() else "spring"
            when = "2027-06-01" if target == "summer" else "2027-03-01"
            (root / "assets/sky").mkdir()
            for ext in ("gif", "png"):
                name = f"assets/sky/{target}-night.{ext}"
                shutil.copyfile(source / name, root / name)
            before = {p.name: hashlib.sha256(p.read_bytes()).digest() for p in folder.iterdir()}
            result = subprocess.run([sys.executable, "-B", "scripts/sky_clock.py"], cwd=root,
                                    env={**os.environ, "PROFILE_INSTANT": when + "T00:00:00Z"},
                                    capture_output=True, timeout=300)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn(b"Expected exactly one flight banner", result.stderr, result.stderr[-800:])
            self.assertEqual(before, {p.name: hashlib.sha256(p.read_bytes()).digest() for p in folder.iterdir()})

    def test_missing_lake_never_advances_only_the_sky(self) -> None:
        source = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as work:
            root = Path(work)
            old = (source / "README.md").read_bytes()
            (root / "README.md").write_bytes(old)
            (root / "assets/sky").mkdir(parents=True)
            for ext in ("gif", "png"):
                name = f"assets/sky/spring-night.{ext}"
                (root / name).write_bytes((source / name).read_bytes())
            with self.assertRaises(FileNotFoundError):
                refresh(root, datetime(2026, 3, 1, 18, 17, tzinfo=timezone.utc))
            self.assertEqual((root / "README.md").read_bytes(), old)
