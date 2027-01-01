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

from curves import Track
from noise import fbm, lattice, ridged, smooth, warp, wrap_x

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
    dip at, and people live at `homes`, so those lie in valleys."""

    def __init__(self, path, hills, seed, rivers, passes, homes=()):
        self.seed, self.hills = seed, hills
        self.path = np.asarray(path, float)
        half = self.path[:, 3].max()
        self.cell = float(np.clip(half / 42, 0.15, 2.0))
        reach = 2.4 * half
        self.x0, self.y0 = self.path[:, 0].min() - reach, self.path[:, 1].min() - reach
        self.shape = (int((np.ptp(self.path[:, 1]) + 2 * reach) / self.cell) + 2, int((np.ptp(self.path[:, 0]) + 2 * reach) / self.cell) + 2)
        x1, y1 = self.x0 + self.shape[1] * self.cell, self.y0 + self.shape[0] * self.cell
        self.rivers = [np.asarray(p, float) for p in rivers if ((p[:, 0] > self.x0) & (p[:, 0] < x1) & (p[:, 1] > self.y0) & (p[:, 1] < y1)).any()]
        self.passes = [p for p in passes if self.x0 < p[0] < x1 and self.y0 < p[1] < y1]
        self.homes = [p for p in homes if self.x0 < p[0] < x1 and self.y0 < p[1] < y1]
        self.grid = self.soft = None

    def key(self):
        here = Path(__file__).parent
        h = hashlib.sha256(b"".join((here / f"{n}.py").read_bytes() for n in ("ranges", "noise", "curves")))
        for a in (self.path, [self.seed, self.hills, self.cell], *self.rivers, [0], *self.passes, [1], *self.homes):
            h.update(np.asarray(a, float).tobytes() + b"|")
        return h.hexdigest()[:20]

    def build(self):
        rows, cols = self.shape
        yy, xx = np.mgrid[0:rows, 0:cols]
        x, y = (self.x0 + xx * self.cell).ravel(), (self.y0 + yy * self.cell).ravel()
        half = self.path[:, 3].max()
        # The belt swings from side to side, in long arcs and in short bends.
        bx = x + half * (1.5 * fbm(x, y, 5.5 * half, 1, self.seed + 1, floor=0.7 * half))
        by = y + half * (1.5 * fbm(x, y, 5.5 * half, 1, self.seed + 2, floor=0.7 * half))
        q = Track([self.path], 1.9 * half, laps=False).query(bx, by)
        idx, d, col, run, side, total = q
        px, py = x[idx], y[idx]
        peak, wide = col[:, 0], np.maximum(col[:, 1], 1)
        ends = smooth(np.minimum(run, total - run) / (1.5 * wide) + 0.3)
        wide = 1.2 * wide * (0.45 + 0.55 * ends) * (1 + 1.0 * fbm(px, py, 3.0 * half, 1, self.seed + 3, floor=0.08 * half))
        u = d / np.maximum(wide, 0.2 * half)
        belt = np.clip(1 - u ** 2, 0, 1) ** 0.7
        # Folds: long parallel ridges with valleys between, strong in some stretches and absent in others.
        across = np.sign(side) * d / half
        fold = fbm(run / 3.5 + 400 * (self.seed % 50), across * half, 0.75 * half, 1, self.seed + 4, floor=0.2 * half)
        rise = belt * np.clip(0.72 + 1.6 * fold + 0.5 * fbm(px, py, 2.2 * half, 1, self.seed + 5, floor=0.3 * half), 0.24, 1.7)
        # Foothills come and go, and some stand on their own out on the plain.
        foothills = 0.16 * np.clip(1.6 - u, 0, 1) * np.clip(0.25 + 1.5 * fbm(px, py, 0.8 * half, 1, self.seed + 6, floor=0.1 * half), 0, 1)
        rise = (rise + foothills) * peak / self.path[:, 2].max() * (0.55 + 0.45 * ends)
        for p in self.passes:
            k = int(np.argmin(np.hypot(px - p[0], py - p[1])))
            if u[k] < 1:
                rise = rise * (1 - 0.8 * np.exp(-((run - run[k]) / (0.16 * half)) ** 2))
        for p in self.homes:
            rise = rise * (1 - 0.9 * np.exp(-((px - p[0]) ** 2 + (py - p[1]) ** 2) / max(7.0, 0.2 * half) ** 2))
        uplift = np.zeros(rows * cols)
        uplift[idx] = np.where((u < 1.6) & (rise > 0.004), rise, 0)
        uplift = uplift.reshape(rows, cols)
        hard = np.exp(0.8 * fbm(x, y, 0.5 * half, self.cell, self.seed + 7)).reshape(rows, cols)
        grid = erode(uplift, hard, self._river_beds(uplift > 0.12))
        # Hillslopes: slides and creep round off what the streams leave.
        grid = ndimage.gaussian_filter(grid, 1.1 if self.hills else 0.55)
        crest = ndimage.maximum_filter(grid, int(0.9 * half / self.cell))
        want = np.zeros(rows * cols)
        want[idx] = peak
        top = np.percentile((crest / np.maximum(want.reshape(rows, cols) / self.path[:, 2].max(), 0.2))[uplift > 0.3 * uplift.max()], 60)
        grid = grid * self.path[:, 2].max() / top
        limit = self.path[:, 2].max() * 1.12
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
