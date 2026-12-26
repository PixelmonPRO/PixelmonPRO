import calendar
import json
from collections import Counter
from datetime import date, datetime, timedelta
from pathlib import Path

from clusters import clusters

PAGES = "https://pixelmonpro.github.io/PixelmonPRO/lake.html"


def public_commits(collection: dict, days: dict[date, int]) -> Counter[date]:
    groups = collection["commitContributionsByRepository"]
    if not isinstance(groups, list):
        raise ValueError("Missing commit groups")
    counts: Counter[date] = Counter()
    for group in groups:
        if not group["repository"] or group["repository"]["visibility"] != "PUBLIC":
            continue
        connection = group["contributions"]
        if connection["pageInfo"]["hasNextPage"] is not False:
            raise ValueError("Truncated public commit history")
        for node in connection["nodes"]:
            when = datetime.fromisoformat(node["occurredAt"].replace("Z", "+00:00"))
            number = node["commitCount"]
            if when.tzinfo is None or when.date() not in days or type(number) is not int or number < 1:
                raise ValueError("Invalid public commit contribution")
            counts[when.date()] += number
    if any(total > days[day] for day, total in counts.items()):
        raise ValueError("Public commits exceed the daily contribution count")
    return counts


def complete_groups(payload: dict, start: date, end: date, fetch) -> list[dict]:
    if payload.get("errors"):
        raise ValueError("GitHub returned partial history")
    groups = payload["data"]["user"]["contributionsCollection"]["commitContributionsByRepository"]
    if len(groups) < 100 and all(not g["contributions"]["pageInfo"]["hasNextPage"] for g in groups):
        return groups
    if start == end:
        raise ValueError("Too many repositories for one day")
    middle = start + (end - start) // 2
    following = middle + timedelta(days=1)
    return complete_groups(fetch(start, middle), start, middle, fetch) + complete_groups(
        fetch(following, end), following, end, fetch)


def snapshot(period: list[date], days: dict[date, int], commits: Counter[date]) -> str:
    months = []
    groups = clusters(days)
    for first in period:
        rows = [[day.day, value, commits[day]] for day, value in sorted(days.items())
                if value and day.replace(day=1) == first]
        month = {"key": first.strftime("%Y-%m"), "size": calendar.monthrange(first.year, first.month)[1],
                 "points": rows}
        monthly = groups.get(first, [])
        if len(monthly) < len(rows):
            month["ends"] = [group[-1][0].day for group in monthly]
        months.append(month)
    return json.dumps({"months": months}, separators=(",", ":")) + "\n"


def guide(period: list[date], days: dict[date, int], commits: Counter[date], pages: bool) -> str:
    total = sum(commits.values())
    date_range = f"{period[0]:%b %Y} – {period[-1]:%b %Y}"
    rows = ["# Lake Trail", "", "[Profile](./README.md) · [Side B](./ACTIVITY.md) · [Flight](./FLIGHT.md)", ""]
    if pages:
        rows += [f"[Play the interactive edition]({PAGES})", ""]
    rows += [f"**{date_range}** · {sum(days.values()):,} contributions · {total:,} public commits", "",
             "The twelve Poké Balls mark the months above the water. Select one on the profile to open "
             "its GitHub calendar. The reflections mark months with activity.", "",
             "The year shows up to 24 lights. Nearby dates in the same month can share one light. "
             "Size reflects their combined activity. A gold ring means at least one public commit. "
             "Select a month to see each day separately. The table keeps every date.", "",
             "The koi swims east at dawn and by day, then west at sunset and at night. "
             "Collected lights fade into ripples and the trail grows. The first public commit turns it gold. "
             "A quiet month leaves open water.", "",
             "| Date | Contributions | Public commits |", "| --- | ---: | ---: |"]
    for day, value in sorted(days.items()):
        if value:
            url = f"https://github.com/PixelmonPRO?tab=overview&from={day}&to={day}"
            rows.append(f"| [{day}]({url}) | {value:,} | {commits[day]:,} |")
    if not any(days.values()):
        rows.append("| No active days | 0 | 0 |")
    rows += ["", "Counts follow the [GitHub contribution calendar]"
             "(https://docs.github.com/en/account-and-profile/reference/profile-contributions-reference). "
             "The public commit column counts commits credited by GitHub in public repositories. "
             "It excludes other types of contribution.", "",
             "Open a local copy of [lake.html](./lake.html) in a browser for the timeline, day picker "
             "and public commits filter."]
    return "\n".join(rows) + "\n"


def outputs(root: Path, period: list[date], days: dict[date, int], commits: Counter[date], pages: bool) -> dict[Path, str]:
    data = snapshot(period, days, commits)
    template = (Path(__file__).resolve().parents[1] / "site/templates/lake.html.in").read_text(encoding="utf-8")
    return {root / "archive/lake.json": data, root / "LAKE.md": guide(period, days, commits, pages),
            root / "lake.html": template.replace("__LAKE_DATA__", data.strip())}
