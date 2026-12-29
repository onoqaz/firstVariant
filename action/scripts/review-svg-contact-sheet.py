"""Optional local visual review. Renders only selected source SVGs; no auto-review status."""
import argparse
import concurrent.futures
import hashlib
import os
from pathlib import Path
import subprocess
import tempfile

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
COURSE = ROOT / "курс по автоэлектрике" / "images"

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("modules", nargs="+", help="IDs e.g. 08 10")
    parser.add_argument("--output", required=True, type=Path, help="Contact sheet PNG")
    parser.add_argument("--cache", type=Path, required=True, help="Local PNG cache outside tracked source")
    parser.add_argument("--jobs", type=int, default=3)
    parser.add_argument("--width", type=int, default=600)
    args = parser.parse_args()
    if not 1 <= args.jobs <= 8 or not 320 <= args.width <= 1800:
        parser.error("jobs 1..8; width 320..1800")
    paths = []
    for mid in args.modules:
        if not mid.isascii() or not mid.isalnum():
            parser.error("invalid module ID")
        selected = sorted((COURSE / ("module_" + mid)).glob("*.svg"))
        if not selected:
            parser.error("no SVGs for " + mid)
        paths.extend(selected)
    cache = args.cache.resolve()
    cache.mkdir(parents=True, exist_ok=True)
    version = subprocess.check_output(["inkscape", "--version"], text=True).strip()
    def render(path):
        digest = hashlib.sha256(path.read_bytes() + f"\0{version}\0{args.width}".encode()).hexdigest()
        target = cache / (digest + ".png")
        if target.is_file():
            return path, target, False
        with tempfile.TemporaryDirectory(dir=cache) as temp:
            output = Path(temp) / "render.png"
            subprocess.run(["inkscape", str(path), f"--export-width={args.width}",
                            f"--export-filename={output}"], check=True,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            os.replace(output, target)
        return path, target, True
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.jobs) as executor:
        results = list(executor.map(render, paths))
    h = int(args.width * 0.62) + 20
    sheet = Image.new("RGB", (args.width * 2, ((len(results) + 1) // 2) * h), "#e9e9e9")
    draw = ImageDraw.Draw(sheet)
    for i, (path, png, _) in enumerate(results):
        with Image.open(png) as src:
            image = src.convert("RGB")
        image.thumbnail((args.width, h - 20))
        x, y = (i % 2) * args.width, (i // 2) * h
        sheet.paste(image, (x, y))
        draw.text((x + 3, y + h - 20), f"{path.parent.name} {path.stem}", fill="black")
    sheet.save(args.output)
    rendered = sum(item[2] for item in results)
    print(f"{len(results)} SVGs: {rendered} rendered, {len(results)-rendered} reused; inspect sheet visually before review.")
if __name__ == "__main__":
    main()
