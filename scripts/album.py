import json
import re
from collections.abc import Callable
from dataclasses import replace
from datetime import date
from html import escape
from pathlib import Path
from string import Template
from xml.etree import ElementTree

from album_art import PALETTES, Edition, landscape, record, ring

HERE = Path(__file__).parent
MonthMap = dict[date, tuple[tuple[int, int], ...]]
MonthLink = Callable[[date], str]
SOUNDCLOUD = "https://soundcloud.com/articunopro"


def month_start(key: str) -> date:
    first = date.fromisoformat(key + "-01")
    if first.strftime("%Y-%m") != key:
        raise ValueError("Invalid month key")
    return first


def read_archive(path: Path) -> MonthMap:
    if not path.is_file():
        return {}
    past = {}
    for key, entries in json.loads(path.read_text(encoding="utf-8")).items():
        first = month_start(key)
        previous = 0
        points = []
        for day, count in entries:
            if type(day) is not int or type(count) is not int or day <= previous or count < 1:
                raise ValueError(f"Invalid archive entry in {key}")
            first.replace(day=day)
            points.append((day, count))
            previous = day
        past[first] = tuple(points)
    return past


def collect(root: Path, period: list[date], days: dict[date, int]) -> list[Edition]:
    archive = read_archive(root / "archive/calendar.json")
    if archive and max(archive) > period[-1]:
        raise ValueError("The calendar is older than the archive")
    current: dict[date, list[tuple[int, int]]] = {first: [] for first in period}
    for day, count in sorted(days.items()):
        if count:
            current[day.replace(day=1)].append((day.day, count))
    archive.update({first: tuple(values) for first, values in current.items()})
    peaks: dict[int, int] = {}
    for first, values in archive.items():
        peaks[first.year] = max(peaks.get(first.year, 1), max((count for _, count in values), default=1))
    return [Edition(first, archive[first], peaks[first.year]) for first in sorted(archive)]


def notes(first: date, entries: dict[str, dict[str, str]]) -> str:
    info = entries.get(first.strftime("%Y-%m"), {})
    if set(info) - {"note", "term", "translation", "reason", "track", "url", "palette"}:
        raise ValueError("Unknown liner note field")
    if not all(isinstance(s, str) and s.strip() for s in info.values()):
        raise ValueError("Invalid liner note")
    if "palette" in info and info["palette"] not in PALETTES:
        raise ValueError("Unknown seasonal palette")
    lines = []
    if "note" in info:
        lines.append(f'<p>{escape(info["note"])}</p>')
    translation = {"term", "translation", "reason"}
    if translation & info.keys() and not translation <= info.keys():
        raise ValueError("A translation needs a term, translation and reason")
    if translation <= info.keys():
        lines.append(f'<p><strong>{escape(info["term"])} → '
                     f'<span lang="ru">{escape(info["translation"])}</span></strong><br>'
                     f'{escape(info["reason"])}</p>')
    if {"track", "url"} & info.keys():
        if not {"track", "url"} <= info.keys():
            raise ValueError("A music pick needs a track and URL")
        if not re.fullmatch(r"https://soundcloud\.com/[\w-]+/[\w-]+/?", info["url"]):
            raise ValueError("Expected a public SoundCloud release URL")
        lines.append(f'<p><a href="{escape(info["url"])}">Season pick · {escape(info["track"])} ↗</a></p>')
    return "".join(lines)


def poll_link(number: int | None) -> str:
    if number is None:
        return ""
    if type(number) is not int or number < 1:
        raise ValueError("Expected a positive discussion number")
    return (f'<a href="https://github.com/PixelmonPRO/PixelmonPRO/discussions/{number}">'
            'Vote for the next palette on GitHub ↗</a>')


def path_for(issue: Edition) -> str:
    return f"archive/{issue.first:%Y/%m}"


def description(issue: Edition, source: MonthLink, note: str, *, current: bool) -> str:
    first = issue.first
    active = len(issue.points)
    days = "".join(f'<li><time datetime="{first.replace(day=day)}">{first:%b} {day}</time>'
                   f'<b>{count:,}</b></li>' for day, count in issue.points)
    listing = f'<ul class="dates">{days}</ul>' if days else '<p>A quiet month. Only the scenery remains.</p>'
    return (f'<article data-issue="{issue.key}"{"" if current else " hidden"}>'
            f'<p class="edition">Side B &nbsp; / &nbsp; {issue.season} {first.year}</p>'
            f'<h1>{first:%B}</h1>'
            f'<div class="summary"><span><b>{issue.total:,}</b> contribution{"s" if issue.total != 1 else ""}</span>'
            f'<span><b>{active}</b> active day{"s" if active != 1 else ""}</span></div>'
            f'{listing}{note}<a class="source" href="{escape(source(first))}">View on GitHub ↗</a></article>')


def selector(issue: Edition, current: bool) -> str:
    prefix = path_for(issue)
    return (f'<a class="month" href="{prefix}.svg" data-key="{issue.key}" '
            f'title="{issue.caption}" aria-label="{issue.caption}"'
            f'{" aria-current=true" if current else ""}>'
            f'<img src="{prefix}-ball.svg" width="60" height="45" alt="">{issue.first:%b}</a>')


def player(issues: list[Edition], source: MonthLink, entries: dict[str, dict[str, str]], poll: str) -> str:
    current = issues[-1]
    years = sorted({issue.first.year for issue in issues}, reverse=True)
    options = "".join(f'<option>{year}</option>' for year in years)
    months = "\n".join(selector(issue, issue == current) for issue in issues)
    descriptions = "\n".join(description(issue, source, notes(issue.first, entries), current=issue == current)
                             for issue in issues)
    page = Template((HERE / "album.html.in").read_text(encoding="utf-8"))
    return page.substitute(current=path_for(current), title=current.caption, months=months,
                           descriptions=descriptions, years=options, poll=poll, sound=SOUNDCLOUD)


def year_book(issues: list[Edition], source: MonthLink) -> str:
    year = issues[0].first.year
    rows = [f"# Side B · {year}", "", "[All years](../README.md) · [Activity](../../ACTIVITY.md)", "",
            "Each sleeve opens the full-size record. The links below it open the two landscapes and the original dates.", ""]
    for issue in reversed(issues):
        key = f"{issue.first:%m}"
        rows.extend([f"### {issue.caption}", "", f"[![{issue.caption}](./{key}.svg)](./{key}.svg)", "",
                     f"[Constellation](./{key}-sky.svg) · [Arkberg](./{key}-ridge.svg) · "
                     f"[GitHub calendar]({source(issue.first)})", ""])
    return "\n".join(rows)


def landing(issue: Edition, entries: dict[str, dict[str, str]], poll: str, pages: bool) -> str:
    page = "[Open the interactive collection](https://pixelmonpro.github.io/PixelmonPRO/) · " if pages else ""
    prefix = path_for(issue)
    return "\n\n".join(filter(None, [
        f"[![Side B · {issue.caption}](./{prefix}.svg)](./{prefix}.svg)",
        f"**{issue.caption}**", notes(issue.first, entries),
        f"{page}[All sleeves](./archive/README.md) · [Constellation](./{prefix}-sky.svg) · "
        f"[Arkberg](./{prefix}-ridge.svg)", poll,
    ]))


def build(root: Path, issues: list[Edition], source: MonthLink, kind: Callable[[int], str],
          *, pages: bool) -> tuple[dict[Path, str], str]:
    config = json.loads((HERE.parent / "editions.json").read_text(encoding="utf-8"))
    entries = config["editions"]
    for key in entries:
        notes(month_start(key), entries)
    issues = [replace(i, palette=entries.get(i.key, {}).get("palette")) for i in issues]
    poll = poll_link(config.get("discussion"))
    archive = root / "archive"
    data = {i.key: i.points for i in issues}
    rows = [f'  "{key}": {json.dumps(values)}' for key, values in data.items()]
    files = {archive / "calendar.json": "{\n" + ",\n".join(rows) + "\n}\n",
             root / "index.html": player(issues, source, entries, poll)}
    for issue in issues:
        prefix = path_for(issue)
        ball = root / "assets/balls" / f"{kind(issue.total)}.svg"
        images = {".svg": record(issue), "-sky.svg": landscape(issue, night=True),
                  "-ridge.svg": landscape(issue, night=False), "-ball.svg": ring(issue, ball.read_text(encoding="utf-8"))}
        for suffix, image in images.items():
            ElementTree.fromstring(image)
            files[root / (prefix + suffix)] = image
    years = ["# Side B", "", "[Back to activity](../ACTIVITY.md)", ""]
    for year in sorted({i.first.year for i in issues}, reverse=True):
        items = [i for i in issues if i.first.year == year]
        files[archive / str(year) / "README.md"] = year_book(items, source)
        years.extend([f"## [{year}](./{year}/README.md)", ""])
        covers = [f'<a href="./{year}/{i.first:%m}.svg"><img src="./{year}/{i.first:%m}.svg" '
                  f'width="32%" alt="{i.caption}"></a>' for i in items]
        for offset in range(0, len(covers), 3):
            years.append("".join(covers[offset:offset + 3]) + "<br>")
        years.append("")
    files[archive / "README.md"] = "\n".join(years)
    return files, landing(issues[-1], entries, poll, pages)
