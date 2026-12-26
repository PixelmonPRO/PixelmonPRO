import calendar
import math
from datetime import date

from album_art import TONES


def disc(first: date, days: dict[date, int]) -> str:
    a, b = TONES[first.month - 1]
    size = calendar.monthrange(first.year, first.month)[1]
    marks = [f'<defs><linearGradient id="wax" x1=".14" y1=".11" x2=".88" y2=".84">'
             '<stop stop-color="#0c1425"/><stop offset=".3" stop-color="#324567"/>'
             '<stop offset=".5" stop-color="#101927"/><stop offset=".78" stop-color="#253950"/>'
             '<stop offset="1" stop-color="#080d18"/></linearGradient>'
             f'<linearGradient id="label" x2=".22" y2=".94"><stop stop-color="{a}"/>'
             f'<stop offset="1" stop-color="{b}"/></linearGradient></defs>',
             '<circle r="41" fill="url(#wax)" stroke="#7489a0" stroke-width="1.4"/>']
    for r in range(17, 40, 2):
        marks.append(f'<circle r="{r}" fill="none" stroke="#cbdfff" stroke-width=".52" opacity=".24"/>')
    for day in range(1, size + 1):
        count = days.get(first.replace(day=day), 0)
        tick = f'<g transform="rotate({(day - 1) * 360 / size:.3f})">'
        if count:
            length = 24 + 13 * min(1.0, math.sqrt(count / 40))
            tick += (f'<path d="M0 -17V-{length:.2f}" stroke="#9afaf2" stroke-width="2.1" stroke-linecap="round"/>'
                     f'<circle cy="-{length:.2f}" r="1.7" fill="#ffefde"/>')
        else:
            tick += '<path d="M0 -36V-38" stroke="#9bafcb" stroke-width="1.1"/>'
        marks.append(tick + '</g>')
    marks.append('<circle r="13.5" fill="url(#label)"/><circle r="2.7" fill="#111e2e"/>')
    return "\n".join(marks)


def star_field(entries: list[tuple[date, int]], anchor: int, side: int, dark: bool) -> str:
    color = "#92deda" if dark else "#246d89"
    gold = "#ffd394" if dark else "#ad5b18"
    ice = "#cbdafb" if dark else "#57509c"
    path, lights = [], []
    count = len(entries)
    if not count:
        return f'<path d="M{anchor} 46h{side * 365}" stroke="{color}" opacity=".24"/>'
    last = None
    for i, (day, value) in enumerate(entries):
        t = (i + .5) / count
        x = anchor + side * (10 + 364 * t)
        arc = 11 * math.sin(t * 3 * math.pi) + 3 * math.sin(t * 6 * math.pi)
        y = 46 + side * arc + 14 * math.sin(day.toordinal() * 2.08)
        if last:
            prev, px, py = last
            adjacent = abs((day - prev).days) == 1
            weight = 'stroke-width="1.4" opacity=".78"' if adjacent else 'stroke-width="1" opacity=".33"'
            path.append(f'<path d="M{px:.1f} {py:.1f}L{x:.1f} {y:.1f}" stroke="{color}" {weight}/>')
        tone = gold if value >= 20 else color if value >= 5 else ice
        r = (4.1 + 6.3 * math.sqrt(min(value, 50) / 50)) * min(1, (23 / count) ** .65)
        lights.append(f'<g transform="translate({x:.1f} {y:.1f}) scale({r:.2f})" fill="{tone}">'
                      '<circle r="1.08" opacity=".1"/>'
                      '<path d="M0 -1.32Q.08 -.09 1.03 0Q.08 .09 0 1.32Q-.08 .09 -1.03 0Q-.08 -.09 0 -1.32"/>'
                      '<circle r=".29"/></g>')
        last = day, x, y
    return "\n".join(path + lights)


def signal(first: date, days: dict[date, int], *, dark: bool) -> str:
    entries = sorted((day, n) for day, n in days.items() if n)
    split = len(entries) // 2
    return "\n".join([
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 92" role="img" aria-labelledby="title">',
        f'<title id="title">{len(entries)} active days and the {first:%B %Y} record</title>',
        star_field(entries[:split][::-1], 425, -1, dark),
        '<g transform="translate(480 46)">', disc(first, days), '</g>',
        star_field(entries[split:], 535, 1, dark),
        '</svg>', ''
    ])
