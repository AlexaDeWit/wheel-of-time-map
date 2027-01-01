#!/usr/bin/env python3
"""Turns the coarse coasts of geometry.json into coasts such as real ones.

  python3 tools/solve/coasts.py [--dir world/skeleton] [--picture out/coasts.png --box X0 Y0 X1 Y1]

Writes coasts.json, which the bake uses instead of the coarse rings. The coarse rings in design.py stay the
authority on where land and sea are. Only the strip along them is worked out here, the way real coasts came about:

1. The land is carried on some way out to sea, and rain wears it into valleys and ridges (ranges.erode()).
2. The sea rises until, along the drawn line, it has taken half the land. Valleys become bays and ridges become
   headlands and islands. How far this reaches depends on the kind of coast.
3. On low coasts, waves and sand close small bays and throw up long barrier islands with lagoons behind them.

The kinds, and where the books or research call for one, are in COASTS of design.py. The coast stays as drawn
near towns, cliffs and roads.
"""
import argparse
import json
import multiprocessing as mp
import pathlib
import sys

import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path[:0] = [str(HERE), str(HERE.parent / "bake")]
import curves  # noqa: E402
import design as D  # noqa: E402
import ranges  # noqa: E402
from bake import coast_tag, near_coast  # noqa: E402
from noise import fbm, smooth  # noqa: E402

CELL = 1.5           # miles
STEPS, DT = 24, 5.0
SWING = 60.0         # miles that the line may leave a long straight stretch between two drawn points
LEAST = 9.0          # square miles of an island that is kept
NARROW = 1.5         # miles: half the width of the narrowest neck or channel that is kept. Tiles have a point every 2
# out: miles that the land is carried on to sea before it drowns. reach: how far the sea may move the drawn line.
# sway: miles of broad swing, in bays and capes some hundred miles apart. sand: how much waves smooth the line. bars: chance of barrier islands. rocks: chance of islets off the shore.
KINDS = {
    "rias":   dict(out=52, reach=44, sand=0.0, bars=0.0, rocks=0.15, sway=16),   # drowned river valleys, as in Galicia
    "fjords": dict(out=75, reach=80, sand=0.0, bars=0.0, rocks=0.3, sway=16),    # long narrow arms of the sea between mountains
    "broken": dict(out=60, reach=50, sand=0.0, bars=0.0, rocks=1.0, sway=12),    # islets and reefs, hardly a harbour
    "isles":  dict(out=70, reach=60, sand=0.0, bars=0.0, rocks=1.0, sway=14, isles=1.0),  # a mountain coast, drowned far out
    "mixed":  dict(out=34, reach=26, sand=0.35, bars=0.1, rocks=0.0, sway=20),    # headlands with wide bays between
    "cliffs": dict(out=18, reach=11, sand=0.0, bars=0.0, rocks=0.0, sway=8),      # an even wall with small coves
    "wall":   dict(out=7, reach=3, sand=0.0, bars=0.0, rocks=0.0, sway=9),    # unbroken cliffs, no harbour at all
    "sands":  dict(out=26, reach=20, sand=1.0, bars=0.9, rocks=0.0, sway=18),     # long beaches, lagoons and barrier islands
    "marsh":  dict(out=30, reach=26, sand=0.25, bars=0.3, rocks=0.0, sway=10),    # low wet land, creeks and mud
}
FIELDS = ("out", "reach", "sand", "bars", "rocks", "sway", "isles")
BAND = 110.0          # miles either side of the drawn line that are worked out


def spaced(path, gap):
    """Points along a line, no farther apart than gap."""
    a = np.asarray([p[:2] for p in path], float)
    return curves.roughen(a, 0, gap, 0) if len(a) > 1 else a


def segments(mask_or_field, x0, y0, cell):
    """Closed rings round where the field is above 0, by marching squares. Land is kept in one piece across a saddle."""
    f = np.pad(np.asarray(mask_or_field, float), 1, constant_values=-1.0)
    f = np.where(np.abs(f) < 1e-6, -1e-6, f)
    on = f > 0
    a, b, c, d = on[:-1, :-1], on[:-1, 1:], on[1:, 1:], on[1:, :-1]
    code = a * 1 + b * 2 + c * 4 + d * 8
    # Edges of a square: 0 bottom, 1 right, 2 top, 3 left. Each step keeps land on its left.
    table = {1: [(0, 3)], 2: [(1, 0)], 3: [(1, 3)], 4: [(2, 1)], 5: [(0, 1), (2, 3)], 6: [(2, 0)], 7: [(2, 3)],
             8: [(3, 2)], 9: [(0, 2)], 10: [(1, 2), (3, 0)], 11: [(1, 2)], 12: [(3, 1)], 13: [(0, 1)], 14: [(3, 0)]}
    cols = f.shape[1]

    def edge(r, c, side):
        """One number for each edge of the grid: even ones run across, odd ones up."""
        return {0: 2 * (r * cols + c), 1: 2 * (r * cols + c + 1) + 1, 2: 2 * ((r + 1) * cols + c), 3: 2 * (r * cols + c) + 1}[side]

    start, end = [], []
    for k, steps in table.items():
        r, c = np.nonzero(code == k)
        for p, q in steps:
            start.append(edge(r, c, p)); end.append(edge(r, c, q))
    start, end = np.concatenate(start), np.concatenate(end)
    follow = dict(zip(start.tolist(), end.tolist()))
    flat = f.ravel()
    rings = []
    while follow:
        first, at = follow.popitem()
        ring = [first]
        while at != first:
            ring.append(at)
            at = follow.pop(at)
        e = np.array(ring)
        i, up = e // 2, e % 2
        j = np.where(up, i + cols, i + 1)
        t = flat[i] / (flat[i] - flat[j])
        r, c = i // cols + t * up, i % cols + t * (1 - up)
        rings.append(np.column_stack([x0 + (c - 1) * cell, y0 + (r - 1) * cell]))
    return rings


def area(r):
    x, y = (r - r[0]).T
    return float((x * np.roll(y, -1) - np.roll(x, -1) * y).sum() / 2)


class Strip:
    """One continent or cluster of islands."""

    def __init__(self, k, rings, world):
        self.seed, self.rings, self.w = 7001 + 31 * k, rings, world
        pts = np.vstack([r for _, r in rings])
        lo, hi = pts.min(0) - BAND - 10, pts.max(0) + BAND + 10
        self.x0, self.y0 = lo
        self.shape = tuple(int(v) for v in np.ceil((hi - lo) / CELL)[::-1] + 1)

    def masks(self):
        rows, cols = self.shape
        out = np.zeros(self.shape, bool)
        xs = self.x0 + np.arange(cols) * CELL
        for _, r in self.rings:
            a = max(0, int((r[:, 1].min() - self.y0) / CELL) - 1)
            b = min(rows, int((r[:, 1].max() - self.y0) / CELL) + 2)
            for s in range(a, b, 256):
                ys = self.y0 + np.arange(s, min(b, s + 256)) * CELL
                x, y = (v.ravel() for v in np.meshgrid(xs, ys))
                out[s:s + len(ys)] |= curves.in_ring(r, x, y).reshape(len(ys), cols)
        return out

    def character(self, x, y):
        """out, reach, sand, bars and rocks at each point: our choice for the country, then what COASTS says."""
        w = self.w
        pts = np.column_stack([x, y])
        hills = np.zeros(len(x))
        for path, half in w["ranges"]:
            d = cKDTree(path).query(pts, distance_upper_bound=4 * half + 90)[0]
            hills = np.maximum(hills, smooth(1.3 - np.maximum(d - half, 0) / 80))
        north = smooth((np.abs(y + 3040) / 60.9 - 50) / 10)   # ice carved the valleys beyond about 55 degrees
        whim = fbm(x, y, 420, CELL, 611, floor=100)
        low = smooth(0.5 - 2.2 * whim) * (1 - hills)
        share = {"fjords": hills * north, "rias": hills * (1 - north), "sands": low}
        share["mixed"] = np.maximum(1 - sum(share.values()), 0)
        value = {f: sum(s * KINDS[k].get(f, 0) for k, s in share.items()) for f in FIELDS}
        for kind, line, near, *_ in w["coasts"]:
            d = cKDTree(line).query(pts, distance_upper_bound=2 * near)[0]
            s = smooth((1.5 * near - d) / near)
            for f in FIELDS:
                value[f] = value[f] + (KINDS[kind].get(f, 0) - value[f]) * s
        return value

    def work(self):
        w = self.w
        drawn = self.masks()
        sd = ndimage.distance_transform_edt(drawn).astype(np.float32) - ndimage.distance_transform_edt(~drawn).astype(np.float32)
        sd = (sd - np.sign(sd) * 0.5) * CELL
        # A small island or narrow arm of the sea can't give up as much ground as a continent or an ocean.
        few = 4
        part = sd[:self.shape[0] // few * few, :self.shape[1] // few * few].reshape(self.shape[0] // few, few, self.shape[1] // few, few)
        n = int(150 / (CELL * few)) | 1
        round_ = np.hypot(*np.mgrid[-(n // 2):n // 2 + 1, -(n // 2):n // 2 + 1]) <= n / 2
        full = []
        for side in (1, -1):
            t = ndimage.gaussian_filter(ndimage.maximum_filter(np.maximum(side * part, 0).max((1, 3)), footprint=round_), 3)
            t = ndimage.zoom(t, few, order=1, grid_mode=True, mode="nearest")
            full.append(np.pad(t, [(0, self.shape[0] - t.shape[0]), (0, self.shape[1] - t.shape[1])], mode="edge"))
        size, own = np.minimum(*full), np.where(sd > 0, *full)
        # An island counts as what it is, also beside a continent.
        names, n = ndimage.label(drawn)
        ids = np.arange(n + 1)
        deep, broad = ndimage.maximum(sd, names, ids), ndimage.sum_labels(drawn, names, ids) * CELL ** 2
        own = np.where(drawn & (broad < 1e5)[names], deep[names], own)
        # Halfway between two lands that were drawn apart runs a sound that stays open.
        nearest = names[tuple(ndimage.distance_transform_edt(~drawn, return_distances=False, return_indices=True))]
        seam = np.zeros(self.shape, bool)
        seam[1:] |= nearest[1:] != nearest[:-1]
        seam[:, 1:] |= nearest[:, 1:] != nearest[:, :-1]
        sound_at = ndimage.distance_transform_edt(~seam).astype(np.float32) * CELL if seam.any() else np.full(self.shape, 1e3, np.float32)
        r, c = np.nonzero((sd < BAND) & (sd > -BAND))
        x, y = self.x0 + c * CELL, self.y0 + r * CELL
        s, small = sd[r, c], np.clip((size[r, c] / 70) ** 0.65, 0.12, 1)
        v = self.character(x, y)
        out, reach = v["out"] * small ** 0.7, v["reach"] * small
        pts = np.column_stack([x, y])

        # 1. Land carried out to sea, and worn down.
        def grid(values, rest=0.0):
            g = np.full(self.shape, rest, np.float32)
            g[r, c] = values
            return g
        bend = v["sway"] * small * fbm(x, y, 190, CELL, self.seed + 10, floor=45)
        s = s + 1.6 * bend * smooth(2 - np.abs(s) / 60)
        edge = s + out * (1 + 0.5 * fbm(x, y, 110, CELL, self.seed + 1))
        land = edge > 0
        hard = np.exp(0.9 * fbm(x, y, 45, CELL, self.seed + 2))
        uplift = np.where(land, np.exp(0.9 * fbm(x, y, 60, CELL, self.seed + 3)), 0)
        pinned = np.full(self.shape, np.nan)
        for path in w["rivers"]:
            q = np.round((path - [self.x0, self.y0]) / CELL).astype(int)
            q = q[(q[:, 0] >= 0) & (q[:, 1] >= 0) & (q[:, 0] < self.shape[1]) & (q[:, 1] < self.shape[0])]
            pinned[q[:, 1], q[:, 0]] = 0
        up = grid(uplift)
        pinned[up == 0] = np.nan
        start = 0.12 * np.maximum(edge, 0) + 5 * np.maximum(fbm(x, y, 42, CELL, self.seed + 4, gain=1.2), -1) + 5
        z = ranges.erode(up, grid(hard, 1.0), pinned, STEPS, DT, grid(np.where(land, start, 0)))
        z = ndimage.gaussian_filter(z.astype(np.float32), 0.9)

        # 2. The sea rises: as high as the middling ground round about.
        wide = 32 / CELL
        on = grid(land)
        level = ndimage.gaussian_filter(z * on, wide) / np.maximum(ndimage.gaussian_filter(on, wide), 1e-4)
        height = np.clip(z[r, c] / np.maximum(level[r, c], 1e-2) - 1, -1, 1.8)
        f = np.where(land, height, -1) * np.maximum(reach, 0.8) + s

        # 3. Sand.
        sand = smooth(v["sand"])
        soft = ndimage.gaussian_filter(np.clip(self.fill(f, r, c, sd), -12, 12), 7 / CELL)
        f = f + (soft[r, c] - f) * sand

        # Rocks and islets, in clusters, a few miles off.
        bumps = fbm(x, y, 9, CELL, self.seed + 5, gain=1.3) + 0.5 * fbm(x, y, 60, CELL, self.seed + 6, floor=20)
        off = np.maximum(-f, 0)
        islet = 15 * (bumps - 0.45 + 0.35 * (v["rocks"] - 1)) - 0.05 * np.maximum(-s - 24, 0) ** 1.3
        f = np.where((v["rocks"] > 0.05) & (off > 0), np.maximum(f, np.minimum(islet, 3)), f)
        # Where a shore is broken, sounds cut its edge into islands.
        sound = 70 * np.abs(fbm(x, y, 34, CELL, self.seed + 12, floor=12)) - 3.5 + 0.9 * np.maximum(s - 10, 0) + 60 * (1 - v["rocks"])
        f = np.where(v["rocks"] > 0.5, np.minimum(f, sound), f)
        isles = fbm(x, y, 75, CELL, self.seed + 11, gain=1.25)
        f = np.where((v["isles"] > 0.05) & (s < 0), np.maximum(f, np.minimum(70 * (isles - 0.16 - 0.5 * (1 - v["isles"])) - 0.22 * np.maximum(-s - 25, 0), 6)), f)

        # The heart of every island that was drawn stays land.
        heart = own[r, c] * (0.55 + 3 * smooth((own[r, c] - 50) / 25))
        f = np.where(sd[r, c] > heart, np.maximum(f, 2), np.where(sd[r, c] < -heart, np.minimum(f, -2), f))

        f = np.where(s < 0, np.minimum(f, sound_at[r, c] - 3 - 1.5 * fbm(x, y, 25, CELL, self.seed + 13)), f)

        # Near what people built, the line stays as drawn.
        calm = np.ones(len(x))
        for tree, still, far in w["calm"]:
            d = tree.query(pts, distance_upper_bound=far)[0]
            calm = np.minimum(calm, smooth((d - still) / (far - still)))
        s = sd[r, c]
        f = s + (f - s) * calm
        # Roads and the land's own rivers stay dry, and rivers reach the sea.
        for tree, room in w["dry"]:
            d = tree.query(pts, distance_upper_bound=room + 3)[0]
            f = np.where(s > 0, np.maximum(f, room - d), f)

        # Barrier islands stand off the smoothed shore, broken by inlets.
        f = self.bars(f, v["bars"] * calm * smooth(small * 2 - 0.5), x, y, r, c, sd)
        return self.trace(f, r, c, sd)

    def fill(self, f, r, c, sd):
        g = np.where(sd > 0, BAND, -BAND).astype(np.float32)
        g[r, c] = f
        return g

    def bars(self, f, chance, x, y, r, c, sd):
        if chance.max() < 0.05:
            return f
        g = self.fill(f, r, c, sd)
        bulk = (ndimage.gaussian_filter((g > 0).astype(np.float32), 16 / CELL) > 0.42) | (g > 0)
        away = (ndimage.distance_transform_edt(~bulk) * CELL)[r, c]
        where = 8 + 6 * fbm(x, y, 90, CELL, self.seed + 7, floor=30)
        here = smooth(2 * (chance - 0.7) + 2.6 * fbm(x, y, 130, CELL, self.seed + 8, floor=50))
        gap = np.abs(fbm(x, y, 34, CELL, self.seed + 9, floor=15))     # an inlet where the noise passes 0
        bar = 2.3 * here - np.abs(away - where) - 3.0 * smooth(1 - gap / 0.05)
        return np.maximum(f, np.where(away > 0, bar, -9))

    def trace(self, f, r, c, sd):
        g = self.fill(np.clip(f, -4, 4), r, c, sd)
        g = ndimage.gaussian_filter(np.clip(g, -4, 4), 0.7)
        land = g > 0
        # No sea cut off from the sea, no specks, and nothing thinner than the tiles can show.
        disc = np.hypot(*np.mgrid[-1:2, -1:2]) <= NARROW / CELL
        opened = ndimage.binary_opening(land, disc)
        shut = ndimage.binary_closing(opened, disc)
        sea, _ = ndimage.label(~shut)
        outer = np.unique(np.r_[sea[0], sea[-1], sea[:, 0], sea[:, -1]])
        land = ~np.isin(sea, outer[outer > 0])
        lumps, n = ndimage.label(land)
        big = ndimage.sum_labels(land, lumps, np.arange(n + 1)) * CELL ** 2 >= LEAST
        big[0] = False
        land = big[lumps]
        # The smooth field where it agrees, and a small step where the clean-up changed the answer.
        g = np.where(land, np.maximum(g, 0.35), np.minimum(g, -0.35))
        g = ndimage.gaussian_filter(g, 0.55)
        found = [p for p in segments(g, self.x0, self.y0, CELL) if area(p) >= LEAST * 0.6]
        # Each piece belongs to the land whose drawn ring is nearest to its middle.
        trees = [(i, cKDTree(ring)) for i, ring in self.rings]
        out = {i: [] for i, _ in self.rings}  # one that has run into another keeps an empty entry
        for p in sorted(found, key=lambda p: -area(p)):
            closed = np.vstack([p, p[:1]])
            held = [i for i, ring in self.rings if curves.in_ring(closed, *ring[::max(1, len(ring) // 40)].T).mean() > 0.4]
            i = max(held, key=lambda i: abs(area(dict(self.rings)[i]))) if held else min(trees, key=lambda t: t[1].query(p[0])[0])[0]
            out.setdefault(i, []).append(p)
        return out


def prepare(geometry, places, lines):
    at, places = places, near_coast(geometry, places)
    pos = np.array([p["pos"] for p in places], float)
    calm = cKDTree(pos)
    lands = [(f["id"], curves.natural(f["ring"], True, f.get("rough", 0.28), 11, calm, most=SWING)) for f in geometry
             if f["kind"] == "land" and not f.get("hole") and np.ptp([p[0] for p in f["ring"]]) < 0.9 * curves.LAP]
    live = [p["pos"] for p in places if p["type"] != "island"]
    built = np.array(live, float)
    rivers = [(f, spaced(f["path"], CELL / 2)) for f in geometry if f["kind"] == "river"]
    world = {
        "ranges": [(spaced(f["path"], 10), float(max(p[3] for p in f["path"]))) for f in geometry if f["kind"] == "range"],
        "rivers": [p for _, p in rivers],
        "coasts": [(kind, spaced(resolve(line, at), 10) if not isinstance(line, str) else np.vstack([r[::8] for i, r in lands if i.startswith(line[5:])]), near, basis, why) for kind, line, near, basis, why in D.COASTS.values()],
        "calm": [(cKDTree(built), 7.0, 30.0),
                 (cKDTree(np.vstack([spaced(f["path"], 2) for f in geometry if f["kind"] == "cliff"])), 5.0, 25.0)],
        "dry": [(cKDTree(np.vstack([spaced(ln["points"], 2) for ln in lines if ln["type"] == "road"])), 6.0),
                (cKDTree(np.vstack([p[:max(2, len(p) - int(6 / CELL))] for _, p in rivers])), 5.0),
                (cKDTree(built), 5.0)],
    }
    boxes, groups = [], []
    for i, ring in lands:
        b = np.r_[ring.min(0) - 40, ring.max(0) + 40]
        hit = [k for k, o in enumerate(boxes) if o is not None and o[0] < b[2] and o[2] > b[0] and o[1] < b[3] and o[3] > b[1]]
        group = [(i, ring)]
        for k in hit:
            b = np.r_[np.minimum(b[:2], boxes[k][:2]), np.maximum(b[2:], boxes[k][2:])]
            group += groups[k]
            boxes[k] = groups[k] = None
        boxes.append(b); groups.append(group)
    groups = [g for g in groups if g]
    groups.sort(key=lambda g: -sum(abs(area(r)) for _, r in g))
    return [Strip(k, g, world) for k, g in enumerate(groups)]


def resolve(line, places):
    at = {p["id"]: p["pos"] for p in places}
    return [[at[p[0]][0] + (p[1] if len(p) > 1 else 0), at[p[0]][1] + (p[2] if len(p) > 2 else 0)] if isinstance(p[0], str) else p for p in line]


_strips = None


def _work(k):
    return _strips[k].work()


def draw(strips, jobs=4):
    global _strips
    _strips = strips
    out = {}
    with mp.get_context("fork").Pool(min(jobs, len(strips))) as pool:
        for got in pool.imap(_work, range(len(strips)), chunksize=1):
            out.update(got)
    return {i: [[[round(float(x), 1), round(float(y), 1)] for x, y in curves.simplify(np.vstack([r, r[:1]]), 0.2)[:-1]] for r in rings]
            for i, rings in sorted(out.items())}


def faults(rings, places, lines, geometry):
    """What the new line got wrong. Ports are on land, roads stay dry, and a river that was on land stays on it until its mouth."""
    bad = []
    all_rings = [np.array(r + r[:1], float) for rs in rings.values() for r in rs]

    def dry(x, y):
        out = np.zeros(len(x), bool)
        for r in all_rings:
            out |= curves.in_ring(r, x, y)
        return out
    pos = np.array([p["pos"] for p in places], float)
    for p, ok in zip(places, dry(*pos.T)):
        if not ok:
            bad.append(f"{p['id']} is in the sea")
    for ln in lines:
        if ln["type"] == "road" and not dry(*spaced(ln["points"], 2).T).all():
            bad.append(f"{ln['id']} runs through the sea")
    for f in geometry:
        if f["kind"] == "river":
            ok = dry(*spaced(f["path"], 1).T)
            last = np.flatnonzero(ok)[-1] if ok.any() else 0
            if not ok[:last].all():
                bad.append(f"{f['id']} runs through the sea")
            turn = np.linspace(0, 2 * np.pi, 16)
            if not f.get("into") and ok[-1] and dry(f["path"][-1][0] + 5 * np.cos(turn), f["path"][-1][1] + 5 * np.sin(turn)).all():
                bad.append(f"{f['id']} ends on land")
    for f in geometry:
        if f["kind"] == "land" and "ice-cap" not in f["id"]:
            if f["id"] not in rings:
                bad.append(f"{f['id']} has no entry")
            elif f["id"] in D.ISLANDS and not dry(*np.array([np.mean(f["ring"], 0)]).T)[0]:
                bad.append(f"{f['id']} is gone")
    return bad


def picture(rings, path, box, width=1400):
    from PIL import Image, ImageDraw
    k = 2 * width / (box[2] - box[0])
    im = Image.new("RGB", (2 * width, int((box[3] - box[1]) * k)), (74, 112, 140))
    d = ImageDraw.Draw(im)
    for rs in rings.values():
        for r in rs:
            d.polygon([((x - box[0]) * k, (box[3] - y) * k) for x, y in r], fill=(206, 202, 170), outline=(60, 60, 50))
    pathlib.Path(path).parent.mkdir(parents=True, exist_ok=True)
    im.resize((width, im.height // 2), Image.LANCZOS).save(path)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dir", type=pathlib.Path, default=ROOT / "world/skeleton")
    ap.add_argument("--only", nargs="*", help="draw only these lands, for --picture, and leave coasts.json alone")
    ap.add_argument("--picture")
    ap.add_argument("--box", nargs=4, type=float, default=(-2300, -2000, 1000, 1400))
    a = ap.parse_args()
    if a.only and not a.picture:
        ap.error("--only needs --picture")
    geometry = json.loads((a.dir / "geometry.json").read_text())["features"]
    places, lines = (json.loads((a.dir / f"{n}.json").read_text()) for n in ("places", "lines"))
    strips = prepare(geometry, places, lines)
    if a.only:
        strips = [s for s in strips if any(i in a.only for i, _ in s.rings)]
    rings = draw(strips)
    if a.picture:
        picture(rings, a.picture, a.box)
    if a.only:
        pathlib.Path(a.picture).with_suffix(".json").write_text(json.dumps(rings))
        return 0
    text = json.dumps({"format": 1, "from": coast_tag(geometry, places, lines), "rings": rings}, separators=(",", ":"))
    (a.dir / "coasts.json").write_text(text.replace('"],"', '"],\n"').replace(']]],"', ']]],\n"') + "\n")
    bad = faults(rings, places, lines, geometry)
    print(f"{sum(map(len, rings.values()))} rings, {sum(len(r) for rs in rings.values() for r in rs)} points, {len(text) / 1e6:.1f} MB")
    print("\n".join(bad) or "No problems found.")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
