"""Draws a shaded picture of the ground straight from the geometry, to look at while working on it.

    python3 tools/bake/preview.py out/preview.png --box -2600 -2000 1000 1500 [--world world] [--width 1200] [--names]
"""
import argparse
import multiprocessing as mp
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np
from PIL import Image, ImageDraw

from bake import build_field, load_world
from noise import wrap_x

# False colours for checking the data. The map's real colours live in src/styles.
COLORS = np.array([(38, 62, 96), (88, 130, 150), (70, 120, 165), (222, 208, 160), (196, 190, 110), (146, 168, 96), (62, 104, 60), (50, 86, 76),
                   (30, 96, 48), (92, 108, 80), (150, 146, 96), (128, 120, 112), (240, 242, 246), (214, 184, 128), (184, 176, 116), (96, 76, 84),
                   (66, 54, 56), (110, 124, 112), (190, 70, 60), (214, 230, 240)], float)


_job = None


def _row(k):
    return _job(k)


def shade(world, box, width):
    x0, y0, x1, y1 = box
    step = (x1 - x0) / width
    xs, ys = np.arange(x0, x1, step), np.arange(y1, y0, -step)
    x, y = np.meshgrid(xs, ys)
    global _job
    _job = lambda k: world.sample(x[k], y[k], step)
    with mp.get_context("fork").Pool() as pool:
        parts = pool.map(_row, range(len(ys)), chunksize=8)
    h, biome, trees, shore, _ = (np.concatenate(p).reshape(x.shape) for p in zip(*parts))
    seen = np.where(shore > 0, h, h * 0.06)
    gy, gx = np.gradient(seen / 6000 * min(14, 5 + step * 3), step)
    light = (0.75 - gx * -0.55 + gy * -0.55 * -1) / np.sqrt(1 + gx ** 2 + gy ** 2)
    c = COLORS[biome] * np.clip(0.35 + 0.85 * light, 0.2, 1.5)[..., None]
    return np.clip(c, 0, 255).astype(np.uint8), h, biome, trees


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("out")
    ap.add_argument("--box", nargs=4, type=float, required=True, metavar=("X0", "Y0", "X1", "Y1"))
    ap.add_argument("--world", default="world")
    ap.add_argument("--width", type=int, default=1200)
    ap.add_argument("--names", action="store_true")
    a = ap.parse_args()
    w = load_world(a.world)
    base, world = build_field(w)
    px, h, *_ = shade(world, a.box, a.width)
    im = Image.fromarray(px)
    d = ImageDraw.Draw(im)
    k = a.width / (a.box[2] - a.box[0])

    def at(p):
        x = p[0] + round(((a.box[0] + a.box[2]) / 2 - p[0]) / 21900) * 21900
        return (x - a.box[0]) * k, (a.box[3] - p[1]) * k
    for pts in base.river_lines.values():
        d.line([at(p) for p in pts], fill=(60, 110, 190), width=1)
    if a.names:
        for p in w["places"]:
            x, y = at(p["pos"])
            if p["importance"] <= 3 and 0 < x < im.width and 0 < y < im.height:
                d.ellipse([x - 2, y - 2, x + 2, y + 2], fill=(200, 30, 30))
                d.text((x + 4, y - 5), p["name"], fill=(20, 10, 10))
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    im.save(a.out)
    print(f"{a.out}: {im.width}x{im.height}, land up to {h.max():.0f} ft; drowned: {base.drowned}")


if __name__ == "__main__":
    main()
