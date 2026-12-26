import os
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

from album_art import SEASONS

PROFILE_CLOCK = timezone(timedelta(hours=3))
PERIODS = ((21, "night"), (17, "sunset"), (9, "day"), (5, "dawn"), (0, "night"))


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
    refresh(Path(__file__).resolve().parents[1], instant())
