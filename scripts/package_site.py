from pathlib import Path
from shutil import copyfile

ROOT = Path(__file__).resolve().parents[1]
STATIC = ("album.css", "album.js", "lake.css", "lake.js")


def package(root: Path, dest: Path) -> None:
    dest.mkdir(parents=True, exist_ok=True)
    if any(dest.iterdir()):
        raise FileExistsError(f"Expected an empty Pages directory: {dest}")

    for name in STATIC:
        text = (root / "site" / name).read_text(encoding="utf-8")
        (dest / name).write_text(text, encoding="utf-8", newline="\n")
    for name in ("index.html", "lake.html"):
        html = (root / name).read_text(encoding="utf-8")
        for asset in STATIC:
            html = html.replace(f'"site/{asset}"', f'"{asset}"')
        (dest / name).write_text(html, encoding="utf-8", newline="\n")

    for pattern in (
        "archive/*/*.svg", "assets/contact/*.svg", "assets/sky/*.mp4", "assets/sky/*.png",
        "assets/intro.gif", "assets/flight.gif", "assets/flight-still.png",
        "assets/midnight.svg", "assets/sunrise.svg", "scripts/motion/water/*.js",
        "scripts/motion/water/*.webp", "scripts/motion/water/cover.png",
        "LICENSE", "NOTICE", "docs/ADDITIONAL-TERMS.txt", "docs/ASSETS.md", "docs/TRADEMARKS.md",
    ):
        sources = list(root.glob(pattern))
        if not sources:
            raise FileNotFoundError(pattern)
        for source in sources:
            target = dest / source.relative_to(root)
            target.parent.mkdir(parents=True, exist_ok=True)
            copyfile(source, target)


if __name__ == "__main__":
    package(ROOT, ROOT / "_site")
