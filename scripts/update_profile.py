import calendar
import json
import re
import subprocess
from datetime import date, datetime, timezone
from pathlib import Path
from xml.etree import ElementTree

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


def month_link(first, count):
    url = month_url(first).replace("&", "&amp;")
    name = f"{first:%B %Y} · {count} contribution{'s' if count != 1 else ''}"
    return (f'<a href="{url}" title="{name}">'
            f'<img alt="{name}" src="./assets/balls/{ball(count)}.svg" width="8%"></a>')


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


def calendar_markup(rows):
    links = [month_link(month, count) for month, count, _ in rows]
    first, last = rows[0][0], rows[-1][0]
    start = f"{first:%b}" if first.year == last.year else f"{first:%b %Y}"
    total = sum(count for _, count, _ in rows)
    active = sum(n for _, _, n in rows)
    stats = (f"{total:,} contribution{'s' if total != 1 else ''} · "
             f"{active} active day{'s' if active != 1 else ''}")
    return ('<p align="center">\n  ' + "".join(links) + "<br>\n"
            f'  <sub>{start} – {last:%b %Y} · <a href="./ACTIVITY.md">{stats}</a></sub>\n</p>')


def crystals(active, night):
    sky = [(5, 4, 58, 38), (72, 4, 199, 10), (96, 11, 163, 17),
           (218, 25, 245, 39), (232, 4, 253, 23), (283, 4, 375, 21), (341, 22, 374, 30)]
    lake = [(165, 112, 246, 119), (222, 99, 247, 111)]
    cells = [(x, y) for left, top, right, bottom in sky + lake
             for y in range(top, bottom, 4) for x in range(left, right, 4)]
    candidates = sorted(cells, key=lambda p: (p[0] * 73 + p[1] * 137 + p[0] * p[1]) % 1013)
    bright = []
    for x, y in candidates:
        if all((x - a)**2 + (y - b)**2 >= 14**2 for a, b in bright):
            bright.append((x, y))
        if len(bright) == 28:
            break
    ordered = bright + [point for point in candidates if point not in bright]
    if active > len(ordered):
        raise ValueError("Not enough places for every active day")
    colors = ("#f2ffff", "#82e6ff") if night else ("#ffffff", "#eafcff")
    stars = ("M0 -3L1 -1L3 0L1 1L0 3L-1 1L-3 0L-1 -1Z",
             "M0 -2L1 0L0 2L-1 0Z", "M0 -2L2 0L0 2L-2 0Z")
    marks = []
    for i, (x, y) in enumerate(ordered[:active]):
        shape = stars[i % 3] if i < len(bright) else "M0 0h1v1H0z"
        marks.append(f'    <path transform="translate({x} {y})" fill="{colors[i % 2]}" d="{shape}"/>')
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


def render(root, today, payload):
    period = months(today)
    days = read_days(payload, period[0], today)
    active = sum(n > 0 for n in days.values())
    rows = monthly_totals(period, days)
    readme, guide = root / "README.md", root / "ACTIVITY.md"
    files = {readme: section(readme, "calendar", calendar_markup(rows)),
             guide: section(guide, "months", monthly_table(rows))}
    for theme in ("midnight", "sunrise"):
        svg = root / "assets" / (theme + ".svg")
        image = replace_section(svg.read_text(encoding="utf-8"), r'  <g id="activity">.*?</g>',
                                crystals(active, theme == "midnight"))
        ElementTree.fromstring(image)
        files[svg] = image
    for _, kind in BALLS:
        ElementTree.parse(root / "assets" / "balls" / (kind + ".svg"))
    for path, text in files.items():
        if path.read_text(encoding="utf-8") != text:
            path.write_text(text, encoding="utf-8", newline="\n")
    print(f"{period[0]} to {today} · {sum(days.values())} contributions · {active} active days")


if __name__ == "__main__":
    now = datetime.now(timezone.utc).date()
    render(ROOT, now, fetch(months(now)[0], now))
