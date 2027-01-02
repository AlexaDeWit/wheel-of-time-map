"""Low country shaped by the streams that drain it, as the mountains in ranges.py are.

Each continent is one grid. The land rises a little everywhere, as much as its `relief` says, while streams run to
the sea and to the rivers of the map and cut it down. Low divides, branching valleys and swells come out of that,
and only the hills above the valley floors are kept: feet to add to the broad height of the land.
"""
import hashlib
import multiprocessing as mp
import os
from pathlib import Path

import numpy as np
from scipy import ndimage

import ranges
from noise import LAP, fbm, smooth, warp, wrap_x

CELLS = 3_000_000  # of a grid, about 3.5 miles apart in the Westlands
SNAP = 50.0        # miles. Without it, a cape that moves by half a mile would redraw the hills of its whole continent
STEPS, DT = 30, 5.0   # long steps, so that streams reach the heart of a continent
FADE = 40.0        # miles over which a grid fades out at its edges
WINDOW = 24.0      # miles over which relief is measured, from valley floor to crest


class Plain:
    """One continent. `relief(x, y, step)` gives feet from valley floor to crest, 0 in the sea."""

    def __init__(self, box, relief, rivers, seed, told):
        self.seed, self.relief, self.told = seed, relief, told
        x0, y0, x1, y1 = box
        self.cell = float(np.clip(np.sqrt((x1 - x0) * (y1 - y0) / CELLS), 1.5, 4.5))
        self.x0, self.y0 = x0 - 6 * self.cell, y0 - 6 * self.cell
        self.shape = (int((y1 - y0) / self.cell) + 13, int((x1 - x0) / self.cell) + 13)
        self.rivers = rivers
        self.grid = None

    def key(self):
        here = Path(__file__).parent
        h = hashlib.sha256(b"".join((here / f"{n}.py").read_bytes() for n in ("plains", "ranges", "noise", "curves", "field")))
        h.update(self.told)
        h.update(np.array([self.x0, self.y0, self.cell, self.seed, *self.shape], float).tobytes())
        return h.hexdigest()[:20]

    def build(self):
        rows, cols = self.shape
        want = np.empty(rows * cols, np.float32)
        across = self.x0 + np.arange(cols) * self.cell
        for a in range(0, rows, 64):  # in strips, to spare memory
            y = self.y0 + np.arange(a, min(rows, a + 64)) * self.cell
            x, y = (v.ravel() for v in np.meshgrid(across, y))
            want[a * cols:a * cols + len(x)] = self.relief(wrap_x(x), y, self.cell)
        want = want.reshape(rows, cols)
        y, x = np.mgrid[0:rows, 0:cols]
        x, y = (self.x0 + x * self.cell).ravel(), (self.y0 + y * self.cell).ravel()
        # Soft and hard ground in patches, so that valleys are not all alike.
        hard = np.exp(0.9 * fbm(x, y, 70, self.cell, self.seed + 1)).reshape(rows, cols)
        land = want > 0
        uplift = np.where(land, np.maximum(want, 3) / 100 * np.exp(0.5 * fbm(x, y, 30, self.cell, self.seed + 2)).reshape(rows, cols), 0)
        water = self._water(land)
        # Streams start out on uneven land that falls to the nearest water, so they find it from everywhere, by winding ways.
        away = ndimage.distance_transform_edt(land & ~np.isfinite(water))
        start = 0.2 * away + np.minimum(away, 8) / 8 * 5 * fbm(x, y, 75, self.cell, self.seed + 4, gain=1.3).reshape(rows, cols)
        grid = ranges.erode(uplift, hard, water, STEPS, DT, np.maximum(start, 0))
        grid = ndimage.gaussian_filter(grid, 0.8)  # creep rounds the crests
        n = int(WINDOW / self.cell) | 1
        floor = ndimage.minimum_filter(grid, n)
        local = ndimage.gaussian_filter(ndimage.maximum_filter(grid, n) - floor, 0.5 * n)
        # The broad height of the land is not ours to set: only what rises above the valley floors is kept. It is
        # stretched from place to place until the relief is the one asked for, and never more than twice that.
        above = np.maximum(grid - ndimage.gaussian_filter(floor, 0.35 * n), 0)
        asked = ndimage.gaussian_filter(want, 2)
        grid = 1.25 * above * asked / np.maximum(local, 1e-3)
        most = 2 * np.maximum(asked, 1)
        self.grid = np.where(land, most * np.tanh(grid / most), 0).astype(np.float32)

    def _water(self, land):
        bed = np.full(self.shape, np.nan)
        for p in self.rivers:
            run = np.r_[0, np.cumsum(np.hypot(*np.diff(p[:, :2], axis=0).T))]
            t = np.arange(0, run[-1], self.cell * 0.5)
            x = np.interp(t, run, np.unwrap(p[:, 0], period=LAP)) - self.x0
            c = np.round((x - np.floor(x / LAP) * LAP) / self.cell).astype(int)
            r = np.round((np.interp(t, run, p[:, 1]) - self.y0) / self.cell).astype(int)
            ok = (r >= 0) & (r < self.shape[0]) & (c >= 0) & (c < self.shape[1])
            r, c = r[ok], c[ok]
            bed[r[land[r, c]], c[land[r, c]]] = 0
        return bed

    def finish(self):
        self.levels = {}

    def read(self, x, y, step):
        """(indices, feet to add, share of it that holds) for the points in reach, or None. The share falls to 0
        towards the edges of the grid, which may cross land of the ice caps."""
        dx = x - self.x0
        dx = dx - np.floor(dx / LAP) * LAP
        c, r = dx / self.cell, (y - self.y0) / self.cell
        idx = np.flatnonzero((c > 2) & (c < self.shape[1] - 3) & (r > 2) & (r < self.shape[0] - 3))
        if not len(idx):
            return None
        blur = round(max(0.0, 0.42 * step / self.cell), 3)
        if blur not in self.levels:
            grid = ndimage.gaussian_filter(self.grid, blur) if blur > 0.3 else self.grid
            self.levels[blur] = ndimage.spline_filter(grid, 2).astype(np.float32)
        px, py = x[idx], y[idx]
        wx, wy = warp(px, py, 9 * self.cell, 1.5 * self.cell, step, self.seed + 3)  # hides the eight directions of the grid
        at = np.stack([r[idx] + (wy - py) / self.cell, c[idx] + (wx - px) / self.cell])
        inside = np.minimum(np.minimum(c[idx], self.shape[1] - 1 - c[idx]), np.minimum(r[idx], self.shape[0] - 1 - r[idx])) * self.cell
        share = smooth((inside - 4 * self.cell) / FADE)
        return idx, share * np.maximum(ndimage.map_coordinates(self.levels[blur], at, order=2, prefilter=False, mode="nearest"), 0), share


def boxes(rings, least=300):
    """Boxes round the continents, one where they overlap. Small islands are left to noise."""
    out = []
    for r in rings:
        b = [r[:, 0].min(), r[:, 1].min(), r[:, 0].max(), r[:, 1].max()]
        if min(b[2] - b[0], b[3] - b[1]) >= least and b[2] - b[0] < 0.9 * LAP:  # not the ice caps
            out.append([SNAP * np.floor(b[0] / SNAP), SNAP * np.floor(b[1] / SNAP), SNAP * np.ceil(b[2] / SNAP), SNAP * np.ceil(b[3] / SNAP)])
    k = 0
    while k < len(out):
        j = next((j for j in range(k + 1, len(out)) if out[j][0] < out[k][2] and out[j][2] > out[k][0] and out[j][1] < out[k][3] and out[j][3] > out[k][1]), None)
        if j is None:
            k += 1
        else:
            o = out.pop(j)
            out[k] = [min(out[k][0], o[0]), min(out[k][1], o[1]), max(out[k][2], o[2]), max(out[k][3], o[3])]
            k = 0
    return out


def _build(p):
    path = ranges.CACHE / f"plain-{p.key()}.npy"
    if path.exists():
        return np.load(path)
    p.build()
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(f"{path.stem}.{os.getpid()}.npy")
    np.save(tmp, p.grid)
    tmp.replace(path)
    return p.grid


_todo = None


def _build_at(k):
    _build(_todo[k])


def build_all(plains):
    """Like ranges.build_all: several at once, kept in out/ranges for the next run."""
    global _todo
    _todo = plains  # a fork hands over what can't be pickled
    if len(plains) > 1:
        with mp.get_context("fork").Pool(min(os.cpu_count(), len(plains))) as pool:
            pool.map(_build_at, range(len(plains)), chunksize=1)
    for p in plains:
        p.grid = _build(p)
        p.finish()
    return plains
