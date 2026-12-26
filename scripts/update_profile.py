import calendar
import json
import math
import os
import re
import subprocess
import tempfile
from datetime import date, datetime, timezone
from pathlib import Path
from xml.etree import ElementTree

import album
import lake_data
from signal_art import signal
from sky_clock import instant as profile_instant, pair, prepare_lake, render_lake

ROOT = Path(__file__).resolve().parents[1]
ACCOUNT = "PixelmonPRO"
QUERY = (ROOT / "scripts/calendar.graphql").read_text(encoding="utf-8")
BALLS = ((50, "master"), (20, "ultra"), (5, "great"), (1, "poke"), (0, "empty"))


def months(today):
    index = today.year * 12 + today.month - 1
    return [date(i // 12, i % 12 + 1, 1) for i in range(index - 11, index + 1)]


def fetch(start, today):
    result = subprocess.run(
        ["gh", "api", "graphql", "-f", "query=" + QUERY, "-f", "login=" + ACCOUNT,
         "-f", f"start={start}T00:00:00Z", "-f", f"end={today}T23:59:59Z"],
        capture_output=True, check=True, timeout=45,
    )
    return json.loads(result.stdout)


def read_days(payload, start, today):
    if payload.get("errors"):
        raise ValueError("GitHub reported an incomplete query")
    data = payload["data"]["user"]["contributionsCollection"]["contributionCalendar"]
    days = {}
    for week in data["weeks"]:
        for item in week["contributionDays"]:
            day = date.fromisoformat(item["date"])
            value = item["contributionCount"]
            if day in days or not start <= day <= today or type(value) is not int or value < 0:
                raise ValueError("Invalid contribution day")
            days[day] = value
    total = data["totalContributions"]
    if type(total) is not int or len(days) != (today - start).days + 1 or sum(days.values()) != total:
        raise ValueError("Incomplete contribution calendar")
    return days


def ball(count):
    return next(name for threshold, name in BALLS if count >= threshold)


def month_url(first):
    end = first.replace(day=calendar.monthrange(first.year, first.month)[1])
    return f"https://github.com/{ACCOUNT}?tab=overview&from={first}&to={end}"


def month_link(first: date, count: int, active: int) -> str:
    url = month_url(first).replace("&", "&amp;")
    name = f"{first:%B %Y} · {count} contribution{'s' if count != 1 else ''}"
    name += f" · {active} active day{'s' if active != 1 else ''}"
    return (f'<a href="{url}" title="{name}">'
            f'<img alt="{name}" src="./archive/{first:%Y/%m}-ball.svg" width="8%"></a>')


def monthly_totals(period, days):
    grouped = {month: [] for month in period}
    for day, count in days.items():
        if count:
            grouped[day.replace(day=1)].append(count)
    return [(month, sum(values), len(values)) for month, values in grouped.items()]


def monthly_table(rows):
    lines = ["| Month | Contributions | Active days |", "| --- | ---: | ---: |"]
    for month, total, active in rows:
        lines.append(f"| [{month:%b %Y}]({month_url(month)}) | {total:,} | {active} |")
    return "\n".join(lines)


def calendar_markup(rows, public: int = 0, pages: bool = False):
    links = [month_link(month, count, active) for month, count, active in rows]
    first, last = rows[0][0], rows[-1][0]
    start = f"{first:%b}" if first.year == last.year else f"{first:%b %Y}"
    total = sum(count for _, count, _ in rows)
    active = sum(n for _, _, n in rows)
    stats = (f"{total:,} contribution{'s' if total != 1 else ''} · "
             f"{active} active day{'s' if active != 1 else ''}")
    lake = lake_data.PAGES if pages else "./LAKE.md"
    commits = f"{public:,} public commit{'s' if public != 1 else ''}"
    return ('<p align="center">\n  ' + "".join(links) + '<br>\n'
            f'  <a href="{lake}" title="Lake Trail · {commits}">\n'
            '    <picture>\n'
            '      <source media="(prefers-reduced-motion: reduce)" srcset="./assets/lake/winter-day.png">\n'
            f'      <img src="./assets/lake/winter-day.gif" width="100%" alt="Koi collecting lights from the calendar · {commits}">\n'
            '    </picture>\n'
            '  </a><br>\n'
            f'  <sub>{start} – {last:%b %Y} · {stats} · {commits.replace(" ", "&nbsp;")}</sub>\n</p>')


WAVES = ((112, 210), (274, 248), (448, 194), (622, 238), (757, 133))


def scales(days):
    counts = [value for _, value in sorted(days.items()) if value]
    marks = []
    for i, count in enumerate(counts):
        position = 0.18 + 3.58 * (i + 0.5) / len(counts)
        part = int(position)
        t = position - part
        x0, y0 = WAVES[part]
        x1, y1 = WAVES[part + 1]
        x = x0 + (x1 - x0) * t
        y = y0 + (y1 - y0) * t * t * (3 - 2 * t)
        slope = 6 * (y1 - y0) * t * (1 - t) / (x1 - x0)
        angle = math.degrees(math.atan(slope))
        height = 0.40 + 0.16 * position
        width = min(height * 1.35, (x1 - x0) * 3.58 / (len(counts) * 23))
        tint = "#fff3a9" if count >= 20 else "#b4fff1" if count >= 5 else "#f2fbff"
        marks.append(f'    <use xlink:href="#scale" fill="{tint}" '
                     f'transform="translate({x:.2f} {y:.2f}) rotate({angle:.2f}) '
                     f'scale({width:.3f} {height:.3f})"/>')
    return "\n".join(['  <g id="activity">', *marks, '  </g>'])


def replace_section(source, pattern, replacement):
    result, changes = re.subn(pattern, lambda _: replacement, source, flags=re.DOTALL)
    if changes != 1:
        raise ValueError("Expected exactly one managed region")
    return result


def section(path, name, content):
    begin, end = f"<!-- {name}:start -->", f"<!-- {name}:end -->"
    current = path.read_text(encoding="utf-8")
    if current.count(begin) != 1 or current.count(end) != 1:
        raise ValueError("Missing or duplicate calendar markers")
    return replace_section(current, begin + ".*?" + end, "\n\n".join([begin, content, end]))


def flight(root, days):
    counts = [value for _, value in sorted(days.items()) if value]
    source = root / "assets/intro.gif"
    with tempfile.TemporaryDirectory() as scratch:
        poster = Path(scratch) / "still.png"
        result = subprocess.run(
            ["go", "run", ROOT / "scripts/flight.go", source, poster],
            input=json.dumps(counts).encode(), stdout=subprocess.PIPE, check=True, timeout=120,
        )
        if not result.stdout.startswith(b"GIF89a") or not result.stdout.endswith(b";"):
            raise ValueError("Incomplete flight animation")
        return {root / "assets/flight.gif": result.stdout if counts else source.read_bytes(),
                root / "assets/flight-still.png": poster.read_bytes()}


def render(root, today, payload, *, pages: bool = False, instant: datetime | None = None):
    period = months(today)
    days = read_days(payload, period[0], today)
    active = sum(n > 0 for n in days.values())
    rows = monthly_totals(period, days)
    readme, guide = root / "README.md", root / "ACTIVITY.md"
    issues = album.collect(root, period, days)
    files, cover = album.build(root, issues, month_url, ball, pages=pages)
    at = instant or datetime(today.year, today.month, today.day, 9, tzinfo=timezone.utc)
    commits = lake_data.public_commits(payload["data"]["user"]["contributionsCollection"], days)
    files.update(lake_data.outputs(root, period, days, commits, pages))
    markup = calendar_markup(rows, sum(commits.values()), pages)
    profile = pair(root, section(readme, "calendar", markup), at)
    for theme in ("dark", "light"):
        illustration = signal(period[-1], days, dark=theme == "dark")
        ElementTree.fromstring(illustration)
        files[root / "assets/sky" / f"orbit-{theme}.svg"] = illustration
    current = section(guide, "months", monthly_table(rows))
    files[guide] = replace_section(current, r"<!-- sleeve:start -->.*?<!-- sleeve:end -->",
                                   f"<!-- sleeve:start -->\n\n{cover}\n\n<!-- sleeve:end -->")
    for theme in ("midnight", "sunrise"):
        svg = root / "assets" / (theme + ".svg")
        image = replace_section(svg.read_text(encoding="utf-8"), r'  <g id="activity">.*?</g>',
                                scales(days))
        ElementTree.fromstring(image)
        files[svg] = image
    for _, kind in BALLS:
        ElementTree.parse(root / "assets" / "balls" / (kind + ".svg"))
    for path, content in flight(root, days).items():
        if not path.exists() or path.read_bytes() != content:
            path.write_bytes(content)
    files[readme] = profile
    for path, text in files.items():
        if not path.exists() or path.read_text(encoding="utf-8") != text:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text, encoding="utf-8", newline="\n")
    print(f"{period[0]} to {today} · {sum(days.values())} contributions · {active} active days")


if __name__ == "__main__":
    instant = profile_instant()
    now = instant.date()
    first = months(now)[0]
    result = fetch(first, now)
    groups = lake_data.complete_groups(result, first, now, fetch)
    result["data"]["user"]["contributionsCollection"]["commitContributionsByRepository"] = groups
    with prepare_lake(ROOT, instant):
        render(ROOT, now, result, pages=os.getenv("SIDE_B_PAGES") == "true", instant=instant)
    render_lake(ROOT, instant, ROOT / "assets/lake")
