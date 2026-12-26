import calendar
import math
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from xml.etree import ElementTree

TEMPLATES = Path(__file__).resolve().parents[1] / "site/templates"
SLEEVE = (TEMPLATES / "sleeve.svg.in").read_text(encoding="utf-8")
VALLEY = (TEMPLATES / "valley.svg.in").read_text(encoding="utf-8")
SEASONS = ("Winter", "Spring", "Summer", "Autumn")
PALETTES = {"frost": ("#6585cf", "#b0f9ff"), "ember": ("#ae537a", "#ffc170"), "aurora": ("#397d97", "#94ffbc")}
TONES = (
    ("#5975c0", "#fca6a1"), ("#678aca", "#8cedfa"), ("#518da7", "#adf5b7"),
    ("#a574d5", "#ffae88"), ("#439b91", "#fcd898"), ("#3389a4", "#f6e59d"),
    ("#b6617b", "#ffd494"), ("#6255af", "#ffb5a6"), ("#a665a0", "#ff9669"),
    ("#b65a59", "#ffc578"), ("#707fba", "#d7bff3"), ("#5767b1", "#89fbec"),
)


@dataclass(frozen=True)
class Edition:
    first: date
    points: tuple[tuple[int, int], ...]
    peak: int
    palette: str | None = None

    @property
    def colors(self) -> tuple[str, str]:
        return PALETTES[self.palette] if self.palette else TONES[self.first.month - 1]

    @property
    def key(self) -> str:
        return self.first.strftime("%Y-%m")

    @property
    def size(self) -> int:
        return calendar.monthrange(self.first.year, self.first.month)[1]

    @property
    def total(self) -> int:
        return sum(count for _, count in self.points)

    @property
    def season(self) -> str:
        return SEASONS[(self.first.month % 12) // 3]

    @property
    def caption(self) -> str:
        n = len(self.points)
        return (f"{self.first:%B %Y} · {self.total:,} contribution{'s' if self.total != 1 else ''}"
                f" · {n} active day{'s' if n != 1 else ''}")

    def x(self, day: int) -> float:
        return 40 + 620 * (day - 1) / (self.size - 1)

    def svg(self, label: str, content: str) -> str:
        marks = ", ".join(f"{day} ({count})" for day, count in self.points)
        desc = "Day (contributions) — " + marks if marks else "No active days."
        return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 420" role="img" '
                'aria-labelledby="title desc" font-family="Segoe UI,Arial,sans-serif">\n'
                f'<title id="title">{label} · {self.caption}</title>\n'
                f'<desc id="desc">{desc}</desc>\n{content}</svg>\n')


def ring(edition: Edition, source: str) -> str:
    n = len(edition.points)
    arc = f'<circle cx="32" cy="24" r="22" fill="none" stroke-width="2.4" '
    marks = arc + 'stroke="#8199b2" opacity=".24"/>'
    if n:
        marks += (arc + f'stroke="#20bcae" pathLength="{edition.size}" stroke-dasharray="{n} {edition.size - n}" '
                  'transform="rotate(-90 32 24)"/>')
    root = ElementTree.fromstring(source)
    title = root.find("{http://www.w3.org/2000/svg}title")
    if title is None or not title.text:
        raise ValueError("Missing ball name")
    body = source.replace(f">{title.text}</title>", f">{title.text} · {edition.caption}</title>")
    if edition.total >= 50:
        dusk, dawn = edition.colors
        body = body.replace("#d69bff", dawn).replace("#995bde", dusk).replace("#ef5a9d", dawn)
        marks = marks.replace("#20bcae", dusk)
        marks += (f'<circle cx="32" cy="24" r="3" fill="{dusk}"/>'
                  f'<circle cx="31.4" cy="23.4" r="1.7" fill="{dawn}"/>')
        for floor, x, y in [(100, 56, 10), (250, 8, 38), (500, 8, 10), (1000, 56, 38)]:
            if edition.total >= floor:
                marks += (f'<g transform="translate({x} {y})">'
                          f'<circle r="6" fill="{dawn}" opacity=".18"/>'
                          '<path d="M0 -6Q.9 -.9 5 0Q.9 .9 0 6Q-.9 .9 -5 0Q-.9 -.9 0 -6" '
                          'fill="#ffe299" stroke="#a85b28" stroke-width=".5"/></g>')
    return body.replace("</svg>", marks + "\n</svg>")


def record(edition: Edition) -> str:
    mid, sun = edition.colors
    grooves = [f'<circle r="{56 + i * 3.6:.1f}" fill="none" stroke="#addef7" '
               f'stroke-width=".56" opacity="{0.31 if i % 4 else 0.17}"/>' for i in range(33)]
    counts = dict(edition.points)
    marks = []
    for day in range(1, edition.size + 1):
        tick = (f'<g transform="rotate({(day-1) * 360 / edition.size:.3f})">'
                '<path d="M0 -165V-176" stroke="#a9b9cc" stroke-width="1.7" opacity=".66"/>')
        if day in counts:
            end = 90 + 74 * math.sqrt(counts[day] / edition.peak)
            tick += (f'<path d="M0 -68V-{end:.2f}" stroke="#81f2e3" stroke-width="6.5" stroke-linecap="round"/>'
                     f'<circle cy="-{end:.2f}" r="5.4" fill="#e6fffa"/>'
                     f'<circle cy="-174" r="3.5" fill="{sun}"/>')
        marks.append(tick + "</g>")
    sleeve = SLEEVE.format(mid=mid, sun=sun, name=f"{edition.first:%B}".upper(),
                           grooves="\n".join(grooves), marks="\n".join(marks))
    return edition.svg("Side B", sleeve)


def stars(edition: Edition) -> str:
    paths: list[str] = []
    lights: list[str] = []
    previous, last_x, last_y = -1, 0.0, 0.0
    for day, count in edition.points:
        strength = math.sqrt(count / edition.peak)
        x = edition.x(day)
        y = 174 - 83 * strength - 33 * math.cos(day * 1.67)
        if previous == day - 1:
            paths.append(f'<path stroke="#cefbff" stroke-width="2" d="M{last_x:.2f} {last_y:.2f}L{x:.2f} {y:.2f}"/>')
        paths.append(f'<path d="M{x:.2f} {y+17:.2f}V340" stroke="#bcdee8" stroke-dasharray="2 6" opacity=".48"/>')
        lights.append(f'<g transform="translate({x:.2f} {y:.2f}) scale({.78 + .73 * strength:.2f})">'
                      '<circle r="12" fill="#fef2c1" opacity=".15"/>'
                      '<path d="M0 -13Q1 -1 10 0Q1 1 0 13Q-1 1 -10 0Q-1 -1 0 -13" fill="#fff2cb"/>'
                      '<circle r="2.5" fill="white"/></g>')
        previous, last_x, last_y = day, x, y
    return "\n".join(paths + lights)


def peaks(edition: Edition) -> str:
    ridges = []
    for day, count in sorted(edition.points, key=lambda pair: -pair[1]):
        strength = math.sqrt(count / edition.peak)
        width, y = 14 + 11 * strength, 317 - 222 * strength
        ridges.append(
            f'<g transform="translate({edition.x(day):.2f} 0)">'
            f'<path d="M-{width:.2f} 339L0 {y:.2f}L{width:.2f} 339Z" fill="url(#mount)"/>'
            f'<path d="M0 {y:.2f}L{width:.2f} 339L-2 339Z" fill="#13768b"/>'
            f'<path d="M-5 {y+14:.2f}L0 {y:.2f}L5 {y+20:.2f}L1 {y+13:.2f}L-2 {y+20:.2f}Z" fill="#efffff"/>'
            f'<circle cy="{y-9:.2f}" r="3.5" fill="#ffd99c"/></g>')
    return "\n".join(ridges)


def landscape(edition: Edition, *, night: bool) -> str:
    ticks = []
    active = dict(edition.points)
    for day in range(1, edition.size + 1):
        x = edition.x(day)
        color, length, weight = ("#91fff2", 14, 4) if day in active else ("#748da3", 7, 2)
        ticks.append(f'<path d="M{x:.2f} 356v{length}" stroke="{color}" stroke-width="{weight}"/>')
        if day in (1, 8, 15, 22, edition.size):
            ticks.append(f'<text x="{x:.2f}" y="400" text-anchor="middle" fill="#e4effc" font-size="21">{day}</text>')
    mid, sun = edition.colors
    scene = VALLEY.format(mid="#304b71" if night else mid, sun=sun if night else "#93dfd5",
                          features=stars(edition) if night else peaks(edition), axis="\n".join(ticks))
    return edition.svg("Constellation" if night else "Arkberg", scene)
