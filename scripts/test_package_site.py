import re
import tempfile
import unittest
from pathlib import Path

from package_site import ROOT, STATIC, package


class PagesTest(unittest.TestCase):
    def test_offline_and_published_pages_load_their_local_files(self):
        with tempfile.TemporaryDirectory() as work:
            dest = Path(work)
            package(ROOT, dest)
            for name in STATIC:
                self.assertEqual((ROOT / "site" / name).read_text(encoding="utf-8"),
                                 (dest / name).read_text(encoding="utf-8"))
            for name in ("index.html", "lake.html"):
                for base in (ROOT, dest):
                    page = (base / name).read_text(encoding="utf-8")
                    for url in re.findall(r'(?:href|src)="([^"]+)"', page):
                        if not url.startswith(("https://", "mailto:", "#")):
                            self.assertTrue((base / url).is_file(), f"{name} links to {url}")
            for season in ("winter", "spring", "summer", "autumn"):
                for phase in ("dawn", "day", "sunset", "night"):
                    for ext in ("png", "mp4"):
                        self.assertTrue((dest / "assets/sky" / f"{season}-{phase}.{ext}").is_file())
            self.assertFalse((dest / "site/editions.json").exists())
            self.assertFalse((dest / "archive/calendar.json").exists())
            self.assertFalse(list(dest.rglob("*.in")))
            with self.assertRaises(FileExistsError):
                package(ROOT, dest)
