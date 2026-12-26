import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
from contextlib import ExitStack, contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path

from album_art import SEASONS

PROFILE_CLOCK = timezone(timedelta(hours=3))
PERIODS = ((21, "night"), (17, "sunset"), (9, "day"), (5, "dawn"), (0, "night"))
PHASES = {name for _, name in PERIODS}


def instant() -> datetime:
    value = os.getenv("PROFILE_INSTANT")
    return datetime.fromisoformat(value).astimezone(timezone.utc) if value else datetime.now(timezone.utc)


def scene(at: datetime) -> tuple[str, str]:
    if at.tzinfo is None:
        raise ValueError("An absolute time is required")
    local = at.astimezone(PROFILE_CLOCK)
    season = SEASONS[(local.month % 12) // 3].lower()
    phase = next(name for hour, name in PERIODS if local.hour >= hour)
    return season, phase


def needs_lake(root: Path, at: datetime) -> bool:
    season, _ = scene(at)
    return any(not (root / "assets/lake" / name).is_file() for name in lake_files(season))


def lake_files(season: str) -> set[str]:
    return {f"{season}-{phase}.{ext}" for phase in PHASES for ext in ("gif", "png")}


def render_lake(root: Path, at: datetime, output: Path) -> None:
    season, _ = scene(at)
    subprocess.run(["node", "scripts/motion/lake.mjs", season, output], cwd=root, check=True, timeout=300)


@contextmanager
def prepare_lake(root: Path, at: datetime):
    if not needs_lake(root, at):
        yield
        return

    folder = root / "assets/lake"
    folder.mkdir(parents=True, exist_ok=True)
    manifest = folder / "manifest.json"
    previous = json.loads(manifest.read_text(encoding="utf-8"))["files"] if manifest.exists() else {}
    season, _ = scene(at)
    upcoming = lake_files(season)
    with tempfile.TemporaryDirectory(dir=folder.parent) as work:
        staging = Path(work)
        render_lake(root, at, staging)
        with ExitStack() as rollback:
            for name in upcoming:
                target = folder / name
                if not target.exists():
                    (staging / name).replace(target)
                    rollback.callback(target.unlink, missing_ok=True)
            yield
            rollback.pop_all()

        for path in staging.glob("*-*.*"):
            path.replace(folder / path.name)
        (staging / "manifest.json").replace(manifest)
        seasonal = set().union(*(lake_files(name.lower()) for name in SEASONS))
        for name in (seasonal - upcoming) & previous.keys():
            path = folder / name
            if path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest() == previous[name]:
                path.unlink()


def banner(root: Path, readme: str, at: datetime) -> str:
    season, phase = scene(at)
    prefix = f"assets/sky/{season}-{phase}"
    for suffix, magic in ((".gif", b"GIF89a"), (".png", b"\x89PNG")):
        with (root / (prefix + suffix)).open("rb") as handle:
            if handle.read(len(magic)) != magic:
                raise ValueError("Invalid sky asset")
    alt = f"Articuno in flight · {season} · {phase}"
    block = (f'<a href="./FLIGHT.md" title="Explore all four seasons and times of day">\n'
             '    <picture>\n'
             f'      <source media="(prefers-reduced-motion: reduce)" srcset="./{prefix}.png">\n'
             f'      <img src="./{prefix}.gif" width="100%" alt="{alt}">\n'
             '    </picture>\n'
             '  </a>')
    pattern = r'<a href="\./FLIGHT\.md" title="[^"]*">\s*<picture>[^<]*(?:<source [^>]+>\s*)<img [^>]+>\s*</picture>\s*</a>'
    result, n = re.subn(pattern, lambda _: block, readme)
    if n != 1:
        raise ValueError("Expected exactly one flight banner")
    return result


def pair(root: Path, readme: str, at: datetime) -> str:
    result = banner(root, readme, at)
    season, phase = scene(at)
    prefix = f"assets/lake/{season}-{phase}"
    for suffix, magic in ((".gif", b"GIF89a"), (".png", b"\x89PNG")):
        with (root / (prefix + suffix)).open("rb") as handle:
            if handle.read(len(magic)) != magic:
                raise ValueError("Invalid lake asset")
        pattern = r"\./assets/lake/[a-z]+-[a-z]+" + re.escape(suffix)
        result, number = re.subn(pattern, "./" + prefix + suffix, result)
        if number != 1:
            raise ValueError("Expected one matching lake image")
    return result


def refresh(root: Path, at: datetime) -> None:
    path = root / "README.md"
    before = path.read_text(encoding="utf-8")
    after = pair(root, before, at)
    if before != after:
        path.write_text(after, encoding="utf-8", newline="\n")


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    now = instant()
    if sys.argv[1:] == ["--needs-lake"]:
        print("yes" if needs_lake(root, now) else "no")
    else:
        with prepare_lake(root, now):
            refresh(root, now)
