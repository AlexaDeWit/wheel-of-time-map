"""Turns coarse hand-drawn lines into natural ones, and measures distance to them."""
import numpy as np
from scipy.spatial import cKDTree

from noise import LAP, X_MIN, lattice


def _signed_hash(p, seed):
    q = np.round(p * 64).astype(np.int64)
    return lattice(q[:, 0], q[:, 1], seed).astype(np.float64) / 2 ** 31 - 1


def seg_len(p):
    return np.hypot(*np.diff(p[:, :2], axis=0).T)


def smooth_curve(p, closed, spacing):
    """A curve through every given point (Catmull-Rom). Extra columns are interpolated straight."""
    p = np.asarray(p, float)
    if closed and np.allclose(p[0, :2], p[-1, :2]):
        p = p[:-1]
    if len(p) < 3:
        return np.vstack([p, p[:1]]) if closed else p
    q = np.vstack([p[-1:], p, p[:2]]) if closed else np.vstack([2 * p[:1] - p[1:2], p, 2 * p[-1:] - p[-2:-1]])
    out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]
        gap = np.hypot(*(c - b)[:2])
        n = max(1, int(np.ceil(gap / spacing)))
        t = (np.arange(n) / n)[:, None]
        # Tangents no longer than the gap, so a short step next to a long one can't loop.
        def tangent(u, v):
            m = (v - u)[:2] / 2
            size = np.hypot(*m)
            return m * min(1.0, gap / size) if size else m
        m1, m2 = tangent(a, c), tangent(b, d)
        xy = ((2 * t ** 3 - 3 * t ** 2 + 1) * b[:2] + (t ** 3 - 2 * t ** 2 + t) * m1
              + (-2 * t ** 3 + 3 * t ** 2) * c[:2] + (t ** 3 - t ** 2) * m2)
        out.append(np.hstack([xy, b[2:] + (c[2:] - b[2:]) * t]))
    return np.vstack(out + [q[-2:-1]])


def roughen(p, rough, down_to, seed, calm=None, most=1e9):
    """Splits every step in two again and again, each time nudging the middle sideways. Nudges depend only on
    position, so a line shared by two features stays shared. `calm` is a tree of points to pass quietly, `most` a limit
    in miles."""
    p = np.asarray(p, float)
    for _ in range(16):
        d = np.diff(p[:, :2], axis=0)
        size = np.hypot(*d.T)
        cut = size > down_to
        if not cut.any():
            break
        mid = (p[:-1] + p[1:]) / 2
        push = _signed_hash(mid[:, :2], seed) * np.minimum(rough * size, most)
        if calm is not None:
            near = calm.query(mid[:, :2])[0]
            push *= np.clip(near / np.maximum(size, 4) - 0.3, 0, 1)
        mid[:, 0] -= d[:, 1] / np.maximum(size, 1e-9) * push
        mid[:, 1] += d[:, 0] / np.maximum(size, 1e-9) * push
        keep = np.ones(2 * len(p) - 1, bool)
        keep[1::2] = cut
        out = np.empty((2 * len(p) - 1, p.shape[1]))
        out[::2], out[1::2] = p, mid
        p = out[keep]
    return p


def natural(p, closed, rough, seed, calm=None, down_to=1.0, most=1e9):
    """Coarse points to a natural line: big irregularities first, then rounding, then small ones."""
    p = np.asarray(p, float)
    if closed and np.ptp(p[:, 0]) >= LAP - 1:
        return _cap(p, rough, seed, down_to)
    if closed and not np.allclose(p[0, :2], p[-1, :2]):
        p = np.vstack([p, p[:1]])
    p = roughen(p, rough, 45, seed, calm, most)
    return roughen(smooth_curve(p, closed, 12), rough, down_to, seed + 1, calm, most)


def _cap(p, rough, seed, down_to):
    """A ring that goes right round the world, such as an ice cap. Its shore must meet itself at the seam, so
    one lap is drawn and repeated on both sides, and the closing sides lie a lap away."""
    pole = p[np.argmax(np.abs(p[:, 1] + 3040)), 1]  # the side farther from the equator
    edge = p[np.abs(p[:, 1] - pole) > 1]
    edge = edge[np.argsort(edge[:, 0])]
    edge = edge[(edge[:, 0] > X_MIN + 1) & (edge[:, 0] < X_MIN + LAP - 1)]
    y = (edge[0, 1] + edge[-1, 1]) / 2
    edge = np.vstack([[X_MIN, y], edge, [X_MIN + LAP, y]])
    one = natural(edge, False, rough, seed, None, down_to)
    laps = np.vstack([one[:-1] - [LAP, 0], one[:-1], one + [LAP, 0]])
    far = pole + (500 if pole > y else -500)  # so that the pole itself is well inside
    return np.vstack([laps, [laps[-1, 0], far], [laps[0, 0], far], laps[:1]])


def simplify(p, tol):
    """Drops points that lie within tol of the line through the ones kept (Douglas-Peucker)."""
    p = np.asarray(p, float)
    keep = np.zeros(len(p), bool)
    keep[[0, -1]] = True
    stack = [(0, len(p) - 1)]
    if np.allclose(p[0, :2], p[-1, :2]) and len(p) > 3:  # a ring needs a second fixed point
        far = int(np.argmax(np.hypot(*(p[:, :2] - p[0, :2]).T)))
        keep[far] = True
        stack = [(0, far), (far, len(p) - 1)]
    while stack:
        a, b = stack.pop()
        if b - a < 2:
            continue
        d, v = p[b, :2] - p[a, :2], p[a + 1:b, :2] - p[a, :2]
        t = np.clip(v @ d / max(d @ d, 1e-12), 0, 1)
        off = np.hypot(*(v - t[:, None] * d).T)
        i = int(np.argmax(off))
        if off[i] > tol:
            keep[a + 1 + i] = True
            stack += [(a, a + 1 + i), (a + 1 + i, b)]
    return p[keep]


def shifts_for(x0, x1, reach):
    """Laps to move a shape by so that copies cover the whole of [X_MIN, X_MIN + LAP] and `reach` round it."""
    if x1 - x0 > 2 * LAP:
        return [0.0]  # already goes round more than once
    lo = int(np.ceil((X_MIN - reach - x1) / LAP))
    hi = int(np.floor((X_MIN + LAP + reach - x0) / LAP))
    return [k * LAP for k in range(lo, hi + 1)]


def nearest(tree, pts, reach):
    """Distance and number of the point of `tree` nearest to each of `pts`. Coasts are drawn on a grid, so two points may
    be exactly as near. The one that comes first by x and then y is taken, whichever others the tree holds."""
    d, v = (a.T for a in tree.query(pts, 2, distance_upper_bound=reach))
    even = np.flatnonzero((d[0] == d[1]) & np.isfinite(d[0]))
    d, v = d[0], v[0]
    if len(even):
        far, all_ = tree.query(pts[even], 8, distance_upper_bound=reach)
        order = np.lexsort(tree.data.T[::-1])
        rank = np.empty(len(order) + 1, int)
        rank[order], rank[-1] = np.arange(len(order)), len(order)
        v[even] = all_[np.arange(len(even)), np.where(far == d[even, None], rank[all_], len(order) + 1).argmin(1)]
    return d, v


class Track:
    """Distance from any points to one or more lines. Extra columns of the lines are read off at the nearest point."""

    def __init__(self, lines, reach, laps=True):
        self.reach = reach
        a, b, along, total, start = [], [], [], [], 0
        verts, prev_seg, next_seg = [], [], []
        for line in lines:
            line = np.asarray(line, float)
            if len(line) < 2:
                line = np.vstack([line, line + 1e-6])
            size = seg_len(line)
            run = np.concatenate([[0], np.cumsum(size)])
            for dx in shifts_for(line[:, 0].min(), line[:, 0].max(), reach) if laps else [0.0]:
                p = line.copy()
                p[:, 0] += dx
                n = len(p) - 1
                a.append(p[:-1]); b.append(p[1:])
                along.append(run[:-1]); total.append(np.full(n, run[-1]))
                verts.append(p[:, :2])
                i = np.arange(n + 1)
                before, after = np.maximum(i - 1, 0), np.minimum(i, n - 1)
                if np.allclose(p[0, :2], p[-1, :2]):
                    before[0], after[-1] = n - 1, 0
                prev_seg.append(start + before); next_seg.append(start + after)
                start += n
        self.a, self.b = np.vstack(a), np.vstack(b)
        self.along, self.total = np.concatenate(along), np.concatenate(total)
        self.near = np.stack([np.concatenate(prev_seg), np.concatenate(next_seg)])
        v = np.vstack(verts)
        self.tree = cKDTree(v)
        self.box = (v[:, 0].min() - reach, v[:, 1].min() - reach, v[:, 0].max() + reach, v[:, 1].max() + reach)

    def query(self, x, y):
        """None if nothing is in reach, else (indices in reach, distance, columns, miles along, side, total).
        Side is above 0 to the left of travel."""
        x0, y0, x1, y1 = self.box
        idx = np.flatnonzero((x > x0) & (x < x1) & (y > y0) & (y < y1))
        if not len(idx) or not len(self.a):
            return None
        pts = np.column_stack([x[idx], y[idx]])
        d, v = nearest(self.tree, pts, self.reach)
        ok = np.isfinite(d)
        if not ok.any():
            return None
        idx, pts, v = idx[ok], pts[ok], v[ok]
        best = None
        for seg in self.near[:, v]:
            a, e = self.a[seg], self.b[seg] - self.a[seg]
            w = pts - a[:, :2]
            t = np.clip((w * e[:, :2]).sum(1) / np.maximum((e[:, :2] ** 2).sum(1), 1e-18), 0, 1)
            off = w - t[:, None] * e[:, :2]
            dist = np.hypot(off[:, 0], off[:, 1])
            cols = a[:, 2:] + t[:, None] * e[:, 2:]
            run = self.along[seg] + t * np.hypot(e[:, 0], e[:, 1]) if self.along is not None else dist
            side = e[:, 0] * w[:, 1] - e[:, 1] * w[:, 0]
            if best is None:
                best = [dist, cols, run, side]
            else:
                closer = dist < best[0]
                best = [np.where(closer, dist, best[0]), np.where(closer[:, None], cols, best[1]),
                        np.where(closer, run, best[2]), np.where(closer, side, best[3])]
        if self.along is None:  # cut by near.py, which leaves the miles out where nobody may ask for them
            return idx, *best[:2], None, None, None
        return (idx, *best, self.total[self.near[0, v]])


class Rings:
    """Inside test and distance to the edge for closed rings: positive inside. Rings may overlap."""

    def __init__(self, rings, reach):
        self.rings = []
        for r in rings:
            r = np.asarray(r, float)[:, :2]
            self.rings.append(r if np.allclose(r[0], r[-1]) else np.vstack([r, r[:1]]))
        self.reach = reach
        self.track = Track(self.rings, reach)
        self.box = self.track.box
        self.copies = []
        for r in self.rings:
            for dx in shifts_for(r[:, 0].min(), r[:, 0].max(), 0):
                self.copies.append(r + [dx, 0])

    def inside(self, x, y):
        out = np.zeros(len(x), bool)
        for r in self.copies:
            out |= in_ring(r, x, y)
        return out

    def signed(self, x, y):
        """Miles to the edge, capped at reach."""
        out = np.full(len(x), float(self.reach))
        q = self.track.query(x, y)
        if q is not None:
            out[q[0]] = q[1]
        return np.where(self.inside(x, y), out, -out)


def in_ring(ring, x, y):
    """Even-odd test. Fast where many points share a y, as the samples of a tile do."""
    out = np.zeros(len(x), bool)
    x0, y0 = ring.min(0)
    x1, y1 = ring.max(0)
    idx = np.flatnonzero((x >= x0) & (x <= x1) & (y >= y0) & (y <= y1))
    if not len(idx):
        return out
    ax, ay = ring[:-1].T
    bx, by = ring[1:].T
    rows, which = np.unique(y[idx], return_inverse=True)
    if len(rows) * 4 > len(idx):  # scattered points: go through the edges instead of the rows
        order = idx[np.argsort(y[idx], kind="stable")]
        # An edge crosses the points with min(ay, by) <= y < max(ay, by).
        lo = np.searchsorted(y[order], np.minimum(ay, by), side="left")
        n = np.searchsorted(y[order], np.maximum(ay, by), side="left") - lo
        edge = np.repeat(np.arange(len(ay)), n)
        point = order[np.arange(n.sum()) - np.repeat(np.cumsum(n) - n, n) + np.repeat(lo, n)]
        cross = ax[edge] + (y[point] - ay[edge]) / (by[edge] - ay[edge]) * (bx[edge] - ax[edge])
        return np.bincount(point[cross <= x[point]], minlength=len(x)) % 2 == 1
    order = np.argsort(which, kind="stable")
    cuts = np.searchsorted(which[order], np.arange(len(rows) + 1))
    for k, row in enumerate(rows):
        hit = (ay > row) != (by > row)
        cross = np.sort(ax[hit] + (row - ay[hit]) / (by[hit] - ay[hit]) * (bx[hit] - ax[hit]))
        mine = idx[order[cuts[k]:cuts[k + 1]]]
        out[mine] = np.searchsorted(cross, x[mine], side="right") % 2 == 1
    return out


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
