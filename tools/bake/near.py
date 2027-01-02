"""The part of the world that one tile can see, and a name for it.

`part_of(world, xs, ys, step)` leaves out whatever is too far off to change a single sample of the tile, and the tile is
drawn from what is left and from nothing else. `name_of` then hashes all that is left. So two tiles with the same
name are the same tile, and whatever this file might leave out by mistake would be missing from every bake alike, where
the tests and the checks see it, and never turn up as an old tile on a new map.

Whoever gives Field something new to draw from adds it to `_field` too. Until then a bake fails for want of it.
"""
import enum
import hashlib
from math import hypot
from types import SimpleNamespace

import numpy as np
from scipy.spatial import cKDTree

from isles import REACH, SEEN
from noise import LAP, X_MIN, wrap_x

PLACE = 45.0          # miles over which a place has a say in what grows round it
KNOWN = 600.0         # miles over which a place that the books pin down vouches for the ground
SPARE = 1.0           # miles left round a tile against rounding


class Box:
    """Where a tile's samples lie, x wrapped as the field wraps it. One that crosses the seam reaches right round."""

    def __init__(self, xs, ys, step):
        x = wrap_x(np.array([xs.min(), xs.max()]))
        self.x0, self.x1 = (float(x[0]), float(x[1])) if x[0] < x[1] and np.ptp(xs) < LAP else (X_MIN, X_MIN + LAP)
        self.y0, self.y1, self.step = float(ys.min()), float(ys.max()), step

    def off(self, x0, y0, x1=None, y1=None):
        """Miles to a point or another box, over whichever lap is shortest."""
        x1, y1 = x0 if x1 is None else x1, y0 if y1 is None else y1
        return hypot(min(max(self.x0 - x1 - k, x0 + k - self.x1, 0) for k in (-LAP, 0, LAP)), max(self.y0 - y1, y0 - self.y1, 0))

    def meets(self, box):
        x0, y0, x1, y1 = box
        return x0 < self.x1 + SPARE and x1 > self.x0 - SPARE and y0 < self.y1 + SPARE and y1 > self.y0 - SPARE

    def cut(self, box):
        x0, y0, x1, y1 = box
        return max(x0, self.x0 - SPARE), max(y0, self.y0 - SPARE), min(x1, self.x1 + SPARE), min(y1, self.y1 + SPARE)


def _bare(like, **given):
    """A new object of the same kind, with only what is given."""
    out = object.__new__(type(like))
    vars(out).update(given)
    return out


def _nearest(box, x, y, reach):
    """Which of some points could be the nearest one within reach of anywhere in the box."""
    dx, dy = np.maximum(box.x0 - x, x - box.x1), np.maximum(box.y0 - y, y - box.y1)
    least = np.hypot(np.maximum(dx, 0), np.maximum(dy, 0))
    most = np.hypot(dx + box.x1 - box.x0, dy + box.y1 - box.y0).min(initial=np.inf)  # some point is this near from everywhere
    return np.flatnonzero(least <= min(reach, most) + SPARE)


def track(t, box, along=False):
    """`along` keeps the miles along each line, which change with every bend that lies before the tile."""
    v = t.tree.data
    keep = _nearest(box, v[:, 0], v[:, 1], t.reach) if box.meets(t.box) else np.zeros(0, int)
    use, near = np.unique(t.near[:, keep], return_inverse=True)
    return _bare(t, reach=t.reach, a=t.a[use], b=t.b[use], near=near.reshape(2, -1), tree=cKDTree(v[keep]), box=box.cut(t.box),
                 along=t.along[use] if along else None, total=t.total[use] if along else None)


def _ring(ring, box):
    """A ring that crosses every row of the box where the whole one does, without the bends that lie wholly to one side."""
    x, y = ring[:, 0], ring[:, 1]
    if x.min() > box.x1 or y.min() > box.y1 or x.max() < box.x0 or y.max() < box.y0:
        return None
    side = np.select([y > box.y1 + SPARE, y < box.y0 - SPARE, x < box.x0 - SPARE, x > box.x1 + SPARE], [1, 2, 3, 4], 0)
    idle = np.zeros(len(ring), bool)
    idle[1:-1] = (side[1:-1] > 0) & (side[:-2] == side[1:-1]) & (side[2:] == side[1:-1])
    return ring[~idle]


def rings(r, box, track_too=True):
    return _bare(r, reach=r.reach, track=track(r.track, box) if track_too else None, box=box.cut(r.box),
                 copies=[c for ring in r.copies if (c := _ring(ring, box)) is not None])


def _window(g, box, pad=8):
    """Rows and columns of a range's or a plain's grid that the box reads, and the blurred copies cut to them."""
    rows, cols = g.shape
    x = np.array([box.x0, box.x1]) - wrap_x(np.array(g.x0))
    lap = np.floor(x / LAP)
    c0, c1 = (x - lap * LAP) / g.cell if lap[0] == lap[1] else (0, cols)
    r0, r1 = (box.y0 - g.y0) / g.cell, (box.y1 - g.y0) / g.cell
    if c0 > cols or r0 > rows or r1 < 0:
        return None
    at = slice(max(0, int(r0) - pad), min(rows, int(r1) + pad)), slice(max(0, int(c0) - pad), min(cols, int(c1) + pad))
    g.level(box.step)
    return dict(x0=g.x0, y0=g.y0, cell=g.cell, shape=g.shape, seed=g.seed, off=(at[0].start, at[1].start),
                levels={k: v[at] for k, v in g.levels.items() if k == g.blur(box.step)}), at


def _field(f, box):
    spans = {}
    for name, more in (("ranges", ("hills", "soft")), ("plains", ())):
        spans[name] = []
        for g in getattr(f, name):
            if got := _window(g, box):
                kept, at = got
                spans[name].append(_bare(g, **kept, **{k: getattr(g, k)[at] if k == "soft" else getattr(g, k) for k in more}))
    seen = [i for i in f.isles.all if i.radius >= SEEN * box.step and box.off(*i.box) < REACH + SPARE]
    places, cities = [], {}
    for p in f.places:
        x, y, r, fields = city = f.cities.get(p["id"], (*p["pos"], 0, False))
        if box.off(*p["pos"]) < PLACE or box.off(x, y) < 2 * r + PLACE:
            places.append({k: p[k] for k in ("id", "type", "pos", "status", "culture") if k in p})
            if p["id"] in f.cities:
                cities[p["id"]] = city
    cliffs = {i: [(drop, track(t, box, along=True)) for drop, t in walls] for i, walls in f.cliffs.items() if any(box.meets(t.box) for _, t in walls)}
    sourced = [(rank, cKDTree(t.data[k])) for rank, t in f.sourced if len(k := _nearest(box, *t.data.T, KNOWN))]
    quiet = f.quiet.data[[box.off(*p) < 3 + SPARE for p in f.quiet.data]] if f.quiet else []
    return _bare(
        f, equator_y=f.equator_y, **spans, places=places, cities=cities, cliffs=cliffs, sourced=sourced, **({"quiet": cKDTree(quiet)} if len(quiet) else {}),
        land=f.land and rings(f.land, box, False), holes=f.holes and rings(f.holes, box, False), shore=f.shore and track(f.shore, box),
        mouths={i: SimpleNamespace(track=track(m.track, box)) for i, m in f.mouths.items() if box.meets(m.track.box)},
        bumps=[b for b in f.bumps if box.off(*b[:2]) < 4 * b[2] + SPARE],
        isles=_bare(f.isles, all=seen, sets={}),
        ground=[(*g[:3], rings(g[3], box), *g[4:]) for g in f.ground if box.meets(g[3].box)],
        uplands=[(feet, edge, rings(r, box)) for feet, edge, r in f.uplands if box.meets(r.box)],
        peaks=[p for p in f.peaks if box.off(*p[:2]) < 1.25 * p[3] + SPARE],
        pads=[p for p in f.pads if box.off(*p[:2]) < 2.6 * p[2] + SPARE],
        passes=[(wide, k, steep) for wide, t, steep in f.passes if len((k := track(t, box)).a)],
        rivers=[("", k) for _, t in f.rivers if len((k := track(t, box)).a)],
        lakes=[("", rings(r, box), level) for _, r, level in f.lakes if box.meets(r.box)])


def part_of(world, xs, ys, step):
    """`world` is a Layered. `xs` and `ys` are the columns and rows of the tile's samples."""
    box = Box(xs, ys, step)
    return _bare(world, base=_field(world.base, box),
                 spots=[(x, y, r, _field(f, box)) for x, y, r, f in world.spots if box.off(x, y) < r + SPARE])


def name_of(*things):
    """A hash of all that some things are made of. Refuses what it doesn't know."""
    h = hashlib.sha256()

    def add(v):
        if v is None or isinstance(v, (bool, int, float, str, bytes, np.generic, enum.Enum)):
            h.update(f"{type(v).__name__} {v!r};".encode())
        elif isinstance(v, np.ndarray):
            h.update(f"array {v.dtype} {v.shape};".encode())
            h.update(np.ascontiguousarray(v).tobytes())
        elif isinstance(v, (list, tuple)):
            h.update(f"{type(v).__name__} {len(v)};".encode())
            for one in v:
                add(one)
        elif isinstance(v, dict):
            h.update(f"dict {len(v)};".encode())
            for k, one in v.items():
                add(k)
                add(one)
        elif isinstance(v, cKDTree):
            add(np.asarray(v.data))
        elif isinstance(v, SimpleNamespace) or type(v).__module__ in OURS and hasattr(v, "__dict__"):
            h.update(f"{type(v).__name__};".encode())
            add(dict(sorted(vars(v).items())))
        else:
            raise TypeError(f"near.py can't name a {type(v)}")
    add(things)
    return h.hexdigest()


OURS = {"curves", "field", "isles", "plains", "ranges"}
