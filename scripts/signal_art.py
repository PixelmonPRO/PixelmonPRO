import calendar
import math
from datetime import date

from album_art import TONES
from clusters import Group, clusters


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
            length = 21 + 16 * min(1.0, math.log1p(count) / math.log(101))
            tick += (f'<path d="M0 -17V-{length:.2f}" stroke="#9afaf2" stroke-width="2.1" stroke-linecap="round"/>'
                     f'<circle cy="-{length:.2f}" r="1.7" fill="#ffefde"/>')
        else:
            tick += '<path d="M0 -36V-38" stroke="#9bafcb" stroke-width="1.1"/>'
        marks.append(tick + '</g>')
    marks.append('<circle r="13.5" fill="url(#label)"/><circle r="2.7" fill="#111e2e"/>')
    return "\n".join(marks)


def star_field(groups: list[Group], brightest: set[date], anchor: int, side: int, dark: bool) -> str:
    color = "#92deda" if dark else "#246d89"
    gold = "#ffd394" if dark else "#ad5b18"
    ice = "#cbdafb" if dark else "#57509c"
    path, lights = [], []
    if not groups:
        return f'<path d="M{anchor} 46h{side * 365}" stroke="{color}" opacity=".24"/>'
    last = None
    for i, group in enumerate(groups):
        first, end = group[0][0], group[-1][0]
        total = sum(n for _, n in group)
        peak = max(n for _, n in group)
        t = (i + .5) / len(groups)
        x = anchor + side * (10 + 364 * t)
        arc = 11 * math.sin(t * 3 * math.pi) + 3 * math.sin(t * 6 * math.pi)
        y = 46 + side * arc + 12 * math.sin(first.toordinal() * 2.08)
        if last:
            prev, px, py = last
            near = ((first - prev).days if side > 0 else (prev - end).days) == 1
            weight = 'stroke-width="1.35" opacity=".58"' if near else 'stroke-width="1" opacity=".28"'
            path.append(f'<path d="M{px:.1f} {py:.1f}L{x:.1f} {y:.1f}" stroke="{color}" {weight}/>')
        last = (end if side > 0 else first), x, y
        tone = gold if peak >= 20 else color if peak >= 5 else ice
        strength = min(1.0, math.log1p(total) / math.log(1501))
        r = 4.2 + 6.9 * strength ** .75
        if len(group) > 1:
            r = (r + 1) * (1.10 if first in brightest else .82)
        details = ", ".join(f"{day.isoformat()} ({n})" for day, n in group)
        lights.append(f'<g transform="translate({x:.1f} {y:.1f}) scale({r:.2f})" fill="{tone}">'
                      f'<title>{details}</title>')
        if len(group) > 1 or total >= 50:
            shine = "sun" if peak >= 20 else "mint" if peak >= 5 else "ice"
            opacity = (.42 + .55 * strength) * (1 if first in brightest else .62)
            lights.append(f'<circle r="1.78" fill="url(#{shine})" opacity="{opacity:.2f}"/>'
                          '<path d="M-.58 -.58L.58 .58M-.58 .58L.58 -.58" '
                          f'stroke="{tone}" stroke-width=".09" opacity=".74"/>')
        else:
            lights.append('<circle r="1.08" opacity=".1"/>')
        lights.append('<path d="M0 -1.28Q.085 -.1 1 0Q.085 .1 0 1.28Q-.085 .1 -1 0Q-.085 -.1 0 -1.28"/>'
                      f'<circle r=".21" fill="{"#ffffee" if dark else "#ffffff"}"/></g>')
    return "\n".join(path + lights)


def signal(first: date, days: dict[date, int], *, dark: bool) -> str:
    bands = clusters(days).values()
    groups = [group for monthly in bands for group in monthly]
    brightest = {max(monthly, key=lambda g: sum(n for _, n in g))[0][0] for monthly in bands}
    count = sum(map(len, groups))
    half = len(groups) // 2
    palette = ("#ffd079", "#70f8ea", "#a0d5ff") if dark else ("#f1983e", "#0dab9c", "#8071db")
    gradients = "".join(f'<radialGradient id="{key}"><stop stop-color="{color}" stop-opacity=".9"/>'
                        f'<stop offset=".44" stop-color="{color}" stop-opacity=".32"/>'
                        f'<stop offset="1" stop-color="{color}" stop-opacity="0"/></radialGradient>'
                        for key, color in zip(("sun", "mint", "ice"), palette))
    return "\n".join([
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 92" role="img" aria-labelledby="title">',
        f'<title id="title">Active days · {count}. Stars · {len(groups)}. Record · {first:%B %Y}</title>',
        f'<defs>{gradients}</defs>',
        star_field(groups[:half][::-1], brightest, 425, -1, dark),
        '<g transform="translate(480 46)">', disc(first, days), '</g>',
        star_field(groups[half:], brightest, 535, 1, dark),
        '</svg>', ''
    ])
