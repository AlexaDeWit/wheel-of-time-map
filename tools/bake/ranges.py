"""Mountains shaped the way real ones are: the ground rises along a wandering belt while rivers cut it down.

Each range is worked out once, on its own fixed grid, before any tile is drawn. Tiles then read that grid, so
height stays a pure function of position. The method is the usual one for landscapes: uplift against stream
erosion, where a stream cuts faster the more ground drains into it and the steeper it runs. It is solved as in
Braun and Willett (2013), "A very efficient O(n), implicit and parallel method to solve the stream power
equation", and used for terrain as in Cordonnier et al. (2016), "Large Scale Terrain Generation from Tectonic
Uplift and Fluvial Erosion". Crests, spurs and side valleys are results, not drawn by hand.
"""
import hashlib
import multiprocessing as mp
import os
from pathlib import Path

import numpy as np
from scipy import ndimage
from scipy.sparse import csr_array
from scipy.sparse.linalg import spsolve_triangular
from scipy.spatial import cKDTree

from curves import Track
from noise import fbm, lattice, ridged, smooth, warp, wrap_x
from spurs import arms

CACHE = Path(__file__).resolve().parent.parent.parent / "out/ranges"
STEPS, DT = 80, 0.6
NEIGHBOURS = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def erode(uplift, hard, pinned, steps=STEPS, dt=DT, start=None):
    """Uplift against stream erosion on a grid. Cells with no uplift, and `pinned` ones, hold their height.
    `start` is the land before, flat if left out."""
    rows, cols = uplift.shape
    live = np.flatnonzero((uplift > 0) | np.isfinite(pinned))
    number = np.full(rows * cols, -1)
    number[live] = np.arange(len(live))
    n = len(live)
    r, c = np.divmod(live, cols)
    up, k = uplift.ravel()[live], hard.ravel()[live]
    fixed = pinned.ravel()[live]
    held = np.isfinite(fixed)
    near = np.full((8, n), -1)
    for j, (dr, dc) in enumerate(NEIGHBOURS):
        ok = (r + dr >= 0) & (r + dr < rows) & (c + dc >= 0) & (c + dc < cols)
        near[j, ok] = number[(r[ok] + dr) * cols + c[ok] + dc]
    far = np.array([np.hypot(*d) for d in NEIGHBOURS])
    edge = (near < 0).any(0)  # drains straight out of the range
    h = (lattice(r, c, 9) / 2.0 ** 32) * 0.4
    if start is not None:
        h = h + start.ravel()[live]
    h[held] = fixed[held]
    at = np.arange(n)
    for _ in range(steps):
        drop = np.where(near >= 0, (h - h[near]) / far[:, None], 0)
        best = drop.argmax(0)
        to = np.where(drop[best, at] > 0, near[best, at], -1)
        to[held] = -1
        order = np.argsort(h, kind="stable")  # lowest first, so each cell comes after the one it drains to
        rank = np.empty(n, int)
        rank[order] = at
        flows = to[order] >= 0
        i, j = np.flatnonzero(flows), rank[to[order[flows]]]
        # Ground drained by each cell: its own, plus that of all cells above it.
        area = spsolve_triangular(csr_array((np.r_[np.ones(n), -np.ones(len(i))], (np.r_[at, j], np.r_[at, i])), (n, n)),
                                  np.ones(n), lower=False, unit_diagonal=True)
        length = far[best[order[i]]]
        cut = dt * k[order[i]] * np.sqrt(area[i]) / length
        out = edge[order] & ~held[order] & ~flows
        diagonal = np.ones(n)
        diagonal[i] += cut
        diagonal[out] += dt * np.sqrt(area[out])
        known = h[order] + dt * up[order]
        known[held[order]] = fixed[order][held[order]]
        level = spsolve_triangular(csr_array((np.r_[diagonal, -cut], (np.r_[at, i], np.r_[at, j])), (n, n)), known, lower=True)
        h[order] = level
    grid = np.zeros(rows * cols)
    grid[live] = np.maximum(h, 0)
    return grid.reshape(rows, cols)


class Range:
    """One range. `rivers` are coarse courses that it must let through, `passes` are points it must
    dip at, and people live or lakes lie at `homes`, so those are in valleys: [x, y],
    or [x, y, miles, share] to say how wide the low ground is and how much of the uplift is missing there. `spurs` says how many side ranges leave on the left
    and on the right, 0 to 1, and `clear(x, y, miles)` whether all is clear of what they must leave alone."""

    def __init__(self, path, hills, seed, rivers, passes, homes=(), spurs=(0, 0), clear=None):
        self.seed, self.hills = seed, hills
        self.path = np.asarray(path, float)
        half = self.path[:, 3].max()
        crest = cKDTree(self.path[:, :2])

        def fits(line):
            x, y = self._unbend(line[:, 0], line[:, 1])  # where it will show on the map
            bx, by = self._bend(x, y)
            if np.hypot(bx - line[:, 0], by - line[:, 1]).max() > 3:
                return False  # the belt folds over itself there, so no one spot shows it
            d, k = crest.query(line[:, :2])
            free = d > 0.7 * self.path[k, 3]  # nearer the crest it is in the range itself
            return clear is None or clear(x[free], y[free], 1.2 * line[free, 3])
        self.belts = [self.path, *arms(self.path, seed, spurs, fits)]
        self.cell = float(np.clip(half / 42, 0.15, 2.0))
        every = np.vstack([np.column_stack([b[:, :2] - r, b[:, :2] + r]) for b in self.belts
                           for r in [1.2 * half + 2.2 * b[:, 3:4]]])
        self.x0, self.y0 = every[:, 0].min(), every[:, 1].min()
        self.shape = (int(np.ptp(every[:, [1, 3]]) / self.cell) + 2, int(np.ptp(every[:, [0, 2]]) / self.cell) + 2)
        x1, y1 = self.x0 + self.shape[1] * self.cell, self.y0 + self.shape[0] * self.cell
        self.rivers = [np.asarray(p, float) for p in rivers if ((p[:, 0] > self.x0) & (p[:, 0] < x1) & (p[:, 1] > self.y0) & (p[:, 1] < y1)).any()]
        self.passes = [p for p in passes if self.x0 < p[0] < x1 and self.y0 < p[1] < y1]
        self.homes = [(*p, 7.0, 0.9)[:4] if len(p) == 2 else tuple(p) for p in homes if self.x0 < p[0] < x1 and self.y0 < p[1] < y1]
        self.grid = self.soft = None

    def key(self):
        here = Path(__file__).parent
        h = hashlib.sha256(b"".join((here / f"{n}.py").read_bytes() for n in ("ranges", "noise", "curves")))
        for a in (*self.belts, [self.seed, self.hills, self.cell], *self.rivers, [0], *self.passes, [1], *self.homes):
            h.update(np.asarray(a, float).tobytes() + b"|")
        return h.hexdigest()[:20]

    def _bend(self, x, y):
        """The belt swings from side to side, in long arcs, and mountains in shorter bends too, so that no crest runs
        straight for long."""
        half = self.path[:, 3].max()

        def sway(seed):
            far = 1.5 * fbm(x, y, 5.5 * half, 1, seed, floor=0.7 * half)
            return far if self.hills else far + 0.75 * fbm(x, y, 1.9 * half, 1, seed + 20, floor=0.45 * half)
        return x + half * sway(self.seed + 1), y + half * sway(self.seed + 2)

    def _unbend(self, x, y):
        px, py = x, y
        for _ in range(14):
            bx, by = self._bend(px, py)
            px, py = px + 0.8 * (x - bx), py + 0.8 * (y - by)
        return px, py

    def _belt(self, line, bx, by, x, y, seed, main):
        """Uplift along one crest line: (indices, share of its own peak, distance in widths, miles along, its peak in feet)."""
        half = line[:, 3].max()
        q = Track([line], 3.2 * half, laps=False).query(bx, by)
        if q is None:
            return None
        idx, d, col, run, side, total = q
        px, py = x[idx], y[idx]
        peak, wide = col[:, 0], np.maximum(col[:, 1], 1)
        ends = smooth(np.minimum(run, total - run) / (1.5 * wide) + 0.3)
        # Broad in one stretch, pinched in the next, and not the same on both flanks.
        swell = 1 + 0.9 * fbm(px, py, 3.0 * half, 1, seed + 3, floor=0.08 * half)
        if main:
            swell = swell * np.exp(0.9 * fbm(run, np.sign(side) * 40 * half, 5 * half, 1, seed + 8, floor=2 * half))
        wide = (1.1 if main else 1.2) * wide * (0.45 + 0.55 * ends) * np.clip(swell, 0.4, 1.9)
        u = d / np.maximum(wide, 0.2 * half)
        belt = np.clip(1 - u ** 2, 0, 1) ** 0.7
        # Folds: long parallel ridges with valleys between, strong in some stretches and absent in others.
        across = np.sign(side) * d / half
        fold = fbm(run / 2.6 + 400 * (seed % 50), across * half, 0.75 * half, 1, seed + 4, floor=0.2 * half)
        rise = belt * np.clip(0.72 + 1.6 * fold + 0.5 * fbm(px, py, 2.2 * half, 1, seed + 5, floor=0.3 * half), 0.24, 1.7)
        # Foothills come and go, sink towards the plain, and some stand on their own out there.
        foothills = 0.17 * np.clip((2.3 - u) / 1.3, 0, 1) ** 1.3 * np.clip(0.3 + 1.7 * fbm(px, py, 0.8 * half, 1, seed + 6, floor=0.1 * half), 0, 1)
        return idx, np.where(u < 2.3, (rise + foothills) * (0.55 + 0.45 * ends), 0), u, run, peak

    def build(self):
        rows, cols = self.shape
        yy, xx = np.mgrid[0:rows, 0:cols]
        x, y = (self.x0 + xx * self.cell).ravel(), (self.y0 + yy * self.cell).ravel()
        half, most = self.path[:, 3].max(), self.path[:, 2].max()
        bx, by = self._bend(x, y)
        rise, want = np.zeros(len(x)), np.zeros(len(x))
        for n, line in enumerate(self.belts):
            got = self._belt(line, bx, by, x, y, self.seed + 1000 * n, n == 0)
            if got is None:
                continue
            idx, up, u, run, peak = got
            if n == 0:
                main = idx, u, run
            # Where an arm leaves its range, the stronger wins but both still show.
            rise[idx] = (rise[idx] ** 3 + (up * peak / most) ** 3) ** (1 / 3)
            want[idx] = np.maximum(want[idx], np.where(u < 1, peak, 0))
        idx, u, run = main
        for p in self.passes:
            k = int(np.argmin(np.hypot(x[idx] - p[0], y[idx] - p[1])))
            if u[k] < 1:
                rise[idx] *= 1 - 0.8 * np.exp(-((run - run[k]) / (0.16 * half)) ** 2)
        for px, py, wide, much in self.homes:
            rise = rise * (1 - much * np.exp(-((x - px) ** 2 + (y - py) ** 2) / max(wide, 0.2 * half) ** 2))
        uplift = np.where(rise > 0.004, rise, 0).reshape(rows, cols)
        hard = np.exp(0.8 * fbm(x, y, 0.5 * half, self.cell, self.seed + 7)).reshape(rows, cols)
        grid = erode(uplift, hard, self._river_beds(uplift > 0.12))
        # Hillslopes: slides and creep round off what the streams leave.
        grid = ndimage.gaussian_filter(grid, 1.1 if self.hills else 0.55)
        crest = ndimage.maximum_filter(grid, int(0.9 * half / self.cell))
        top = np.percentile((crest / np.maximum(want.reshape(rows, cols) / most, 0.2))[uplift > 0.3 * uplift.max()], 60)
        grid = grid * most / top
        limit = most * 1.12
        grid = np.where(grid > 0.8 * limit, 0.8 * limit + 0.2 * limit * np.tanh((grid - 0.8 * limit) / (0.2 * limit)), grid)
        self.grid = grid.astype(np.float32)

    def _river_beds(self, inside):
        """Heights to hold along the rivers of the map: low where one crosses the range, climbing to a source in it."""
        bed = np.full(self.shape, np.nan)
        for p in self.rivers:
            size = np.hypot(*np.diff(p[:, :2], axis=0).T)
            run = np.r_[0, np.cumsum(size)]
            t = np.arange(0, run[-1], self.cell * 0.5)
            c = np.round((np.interp(t, run, p[:, 0]) - self.x0) / self.cell).astype(int)
            r = np.round((np.interp(t, run, p[:, 1]) - self.y0) / self.cell).astype(int)
            ok = (r >= 0) & (r < self.shape[0]) & (c >= 0) & (c < self.shape[1])
            within = np.zeros(len(t), bool)
            within[ok] = inside[r[ok], c[ok]]
            if not within.any():
                continue
            level = np.zeros(len(t))
            if within[0]:  # rises here: leave the first miles free, so that the source lies under a real slope
                out = int(np.argmin(within)) if not within.all() else len(t)
                level[:out] = 1.6 * (1 - np.arange(out) / out) ** 1.6
                within[:max(1, out // 5)] = False
            bed[r[within], c[within]] = level[within]
        return bed

    def finish(self):
        """What reading needs: a smooth version for the bulk, and blurred copies made on demand for coarse tiles."""
        half = self.path[:, 3].max()
        self.soft = ndimage.gaussian_filter(self.grid, 0.22 * half / self.cell)
        self.levels = {}

    def level(self, step):
        """The grid for samples `step` apart. Blurred just enough that single summits don't flicker in and out."""
        blur = round(max(0.0, 0.42 * step / self.cell), 3)
        if blur not in self.levels:
            grid = ndimage.gaussian_filter(self.grid, blur) if blur > 0.3 else self.grid
            self.levels[blur] = ndimage.spline_filter(grid, 2).astype(np.float32)
        return self.levels[blur]

    def read(self, x, y, step):
        """(indices, feet to add, bulk in feet) for the points in reach, or None."""
        dx = x - wrap_x(np.array(self.x0))
        dx = dx - np.floor(dx / 21900.0) * 21900.0
        c, r = dx / self.cell, (y - self.y0) / self.cell
        idx = np.flatnonzero((c > 2) & (c < self.shape[1] - 3) & (r > 2) & (r < self.shape[0] - 3))
        if not len(idx):
            return None
        px, py = x[idx], y[idx]
        # A slight bend hides the grid, whose streams can only run in eight directions.
        wx, wy = warp(px, py, 9 * self.cell, 1.5 * self.cell, step, self.seed + 12)
        at = np.stack([r[idx] + (wy - py) / self.cell, c[idx] + (wx - px) / self.cell])
        h = np.maximum(ndimage.map_coordinates(self.level(step), at, order=2, prefilter=False, mode="nearest"), 0)
        bulk = ndimage.map_coordinates(self.soft, at, order=1, mode="nearest")
        if step < 2 * self.cell:  # crags finer than the grid
            fine = ridged(px, py, 3.2 * self.cell, step, self.seed + 5) - 0.45
            h = np.maximum(h + (0.10 if self.hills else 0.26) * np.minimum(h, bulk * 1.2) * fine, 0)
        return idx, h, 1.5 * bulk


def _build(r):
    path = CACHE / f"{r.key()}.npy"
    if path.exists():
        return np.load(path)
    r.build()
    CACHE.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(f"{path.stem}.{os.getpid()}.npy")
    np.save(tmp, r.grid)
    tmp.replace(path)
    return r.grid


def build_all(ranges):
    """Works out every range, several at once, and keeps the results in out/ranges for the next run."""
    missing = [r for r in ranges if not (CACHE / f"{r.key()}.npy").exists()]
    if len(missing) > 1:
        missing.sort(key=lambda r: -r.shape[0] * r.shape[1])
        with mp.get_context("fork").Pool(min(os.cpu_count(), len(missing))) as pool:
            pool.map(_build, missing, chunksize=1)
    for r in ranges:
        r.grid = _build(r)
        r.finish()
    return ranges
