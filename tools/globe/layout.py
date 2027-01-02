"""Lays the flat world on a globe: world/skeleton/*.json -> world/skeleton/globe.json and globe-report.md.

No land is stretched if that can be helped, and the open oceans take up what does not fit. The result is a grid of
directions from the middle of the globe. The map reads it as a cubic B-spline (src/core/globe.ts), so that there
is no edge or kink anywhere. Flat book miles stay the only coordinates in the data."""
import heapq, json, math, sys
from pathlib import Path
import numpy as np
from scipy.ndimage import distance_transform_edt, label, zoom
from scipy.optimize import minimize
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parents[2]
SKEL = HERE / 'world' / 'skeleton'
COLS, ROWS = 128, 65                     # both poles have a row
FREE_ROWS = 3                            # next to a pole, where the grid is a plain one
SMOOTH, SEA = 5e-4, 1.2e-3                 # how much bending and sea count against a land's shape
# How firmly a land keeps its shape. The ice has no shape that anyone knows.
FIRM = {'westlands': 1.0, 'seanchan-north': 0.35, 'seanchan-south': 0.35, 'land-of-the-madmen': 0.35}

meta = json.loads((SKEL / 'meta.json').read_text())
features = json.loads((SKEL / 'geometry.json').read_text())['features']
places = {p['id']: p for p in json.loads((SKEL / 'places.json').read_text())}
XMIN, YMAX, EQ = meta['xMin'], meta['yMax'], meta['equatorY']
LAP = meta['xMax'] - XMIN
R = LAP / 2 / math.pi
POLE = EQ + LAP / 4                      # where the grid's first row lies
STEP = LAP / COLS


def unit(lon, lat):
    return np.stack([np.cos(lat) * np.sin(lon), np.sin(lat), np.cos(lat) * np.cos(lon)], -1)  # y is north


def grid(cols, rows):
    x = XMIN + np.arange(cols) * LAP / cols
    y = POLE - np.arange(rows) * (LAP / 2) / (rows - 1)
    return np.meshgrid(x, y)


def masks(cols, rows):
    """How firm each node is, and which are land."""
    k = 4
    firm, land = np.zeros((rows, cols)), np.zeros((rows, cols), bool)
    for f in features:
        if f['kind'] != 'land' or 'ice-cap' in f['id'] or f.get('hole'):
            continue
        img = Image.new('L', (cols * k, rows * k))
        px = [((x - XMIN) / LAP * cols * k, (POLE - y) / (LAP / 2) * (rows - 1) * k) for x, y in f['ring']]
        ImageDraw.Draw(img).polygon(px, fill=1)
        m = np.asarray(img)[::k, ::k] > 0
        land |= m
        firm = np.maximum(firm, m * FIRM.get(f['id'], 0))
    # Nobody has measured the far north, where there is least room: the Blight and what lies behind it give way first.
    X, Y = grid(cols, rows)
    core = np.clip((1100 - np.abs(X + 300)) / 400, 0, 1)
    firm = firm * np.where(firm > 0, np.maximum(0.04, 1 - np.clip((Y - (500 + 500 * core)) / 500, 0, 1)), 1)
    firm = firm * (1 + 5 * np.clip((800 - np.abs(X + 650)) / 300 + 2, 0, 1) * (Y > -2100) * (firm >= 0.5))
    # Firmness dies away offshore, so that coasts, bays and near islands keep their shape as well.
    wide = np.concatenate([firm] * 3, 1)
    d, (r, c) = distance_transform_edt(wide == 0, return_indices=True)
    miles = d[:, cols:2 * cols] * LAP / cols
    near = wide[r, c][:, cols:2 * cols]
    return np.maximum(near * np.exp(-miles / 260), SEA), land


def energy(v, shape, w, y_lat, tar, guide, wg):
    rows, cols, _ = shape
    v = v.reshape(shape)
    n = np.linalg.norm(v, axis=-1, keepdims=True)
    P = v / n
    G = np.zeros_like(P)
    h = LAP / cols / R
    e = 0.0
    # Edges and diagonals keep their lengths. Each is a chord.
    for dc, dr, share in ((1, 0, 1.0), (0, 1, 1.0), (1, 1, 0.5), (-1, 1, 0.5)):
        A = P[:rows - dr]
        B = np.roll(P, -dc, 1)[dr:]
        ww = np.minimum(w[:rows - dr], np.roll(w, -dc, 1)[dr:]) * share
        L = 2 * math.sin(h * math.hypot(dc, dr) / 2)
        D = B - A
        len_ = np.linalg.norm(D, axis=-1) + 1e-12
        s = len_ / L - 1
        e += (ww * s * s).sum()
        g = (2 * ww * s / L / len_)[..., None] * D
        G[:rows - dr] -= g
        full = np.zeros_like(P)
        full[dr:] = g
        G += np.roll(full, dc, 1)
    # No sea may fold up: each corner of a cell keeps a fifth of the area it has on a plain globe.
    for dc, dr in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
        rows_ = slice(1, rows - 1)
        A, B, C = P[rows_], np.roll(P, -dc, 1)[rows_], P[1 + dr:rows - 1 + dr]
        plain = h * h * np.cos(y_lat[rows_])
        BC = np.cross(B, C) * (-dc * dr)
        short = np.maximum(0, 0.2 - (A * BC).sum(-1) / plain)
        e += 2 * (short * short).sum()
        g = (-4 * short / plain * (-dc * dr))[..., None]
        G[rows_] += g * np.cross(B, C)
        full = np.zeros_like(P)
        full[rows_] = g * np.cross(C, A)
        G += np.roll(full, dc, 1)
        G[1 + dr:rows - 1 + dr] += g * np.cross(A, B)
    # Stretch may only change slowly from place to place.
    Lp = np.zeros_like(P)
    Lp[1:-1] = np.roll(P, 1, 1)[1:-1] + np.roll(P, -1, 1)[1:-1] + P[2:] + P[:-2] - 4 * P[1:-1]
    k = (Lp * P).sum(-1, keepdims=True)
    T = Lp - k * P
    c = SMOOTH / h ** 4
    e += c * (T * T).sum()
    Q = 2 * c * T
    G += np.roll(Q, 1, 1) + np.roll(Q, -1, 1) - 4 * Q - k * Q
    G[1:] += Q[:-1]
    G[:-1] += Q[1:]
    # North and south hold, roughly, and Tar Valon's latitude exactly enough.
    s = P[..., 1] - np.sin(y_lat)
    wl = 0.004 + 40 * tar
    e += (wl * s * s).sum()
    G[..., 1] += 2 * wl * s
    d = P - guide
    e += (wg[..., None] * d * d).sum()
    G += 2 * wg[..., None] * d
    for r in (slice(0, FREE_ROWS), slice(rows - FREE_ROWS, rows)):
        G[r] = 0
    G = (G - (G * P).sum(-1, keepdims=True) * P) / n
    return e, G.ravel()


def start(cols, rows, shift):
    """Every latitude stretched by hand: lands at true width, Seanchan moved by `shift` radians, oceans between."""
    X, Y = grid(cols, rows)
    lat = (Y - EQ) / R
    k = 1 / np.cos(np.clip(lat, -0.95, 1.05))
    flat = X / R
    west, east = -15000, 4400                    # middle of Seanchan, and Shara's coast
    lon = np.where(X > -2400, flat * k, 0)
    lon_sea = (-14000 / R) + shift
    lon = np.where(X <= -10600, lon_sea + (X + 14000) / R * k, lon)
    a, b = lon_sea + 3400 / R * k, -2400 / R * k
    t = (X + 10600) / 8200
    lon = np.where((X > -10600) & (X <= -2400), a + (b - a) * t, lon)
    fade = np.clip((np.abs(lat) - 1.15) / 0.3, 0, 1)
    lon = lon * (1 - fade) + flat * fade
    return unit(lon, lat)


def solve(shift, sizes=(64, 128)):
    P = None
    for cols in sizes:
        rows = cols // 2 + 1
        X, Y = grid(cols, rows)
        w, _ = masks(cols, rows)
        lat = (Y - EQ) / R
        if P is None:
            P = start(cols, rows, shift)
        else:
            P = np.stack([zoom(np.concatenate([P[..., i], P[:, :1, i]], 1), (rows / P.shape[0], (cols + 1) / (P.shape[1] + 1)), order=1, grid_mode=False)[:, :cols] for i in range(3)], -1)
            P /= np.linalg.norm(P, axis=-1, keepdims=True)
        plain = unit(X / R, lat)
        for r in (slice(0, FREE_ROWS), slice(rows - FREE_ROWS, rows)):
            P[r] = plain[r]
        tar = np.exp(-((X / 120) ** 2 + (Y / 120) ** 2))
        # Only two things are told where to be: Tar Valon's longitude and, loosely, Seanchan's.
        guide = np.where((X < -8000)[..., None], unit((X + 14000) / R / np.cos(0.25) - 14000 / R + shift, lat), unit(X / R / np.cos(lat), lat))
        wg = 40 * np.exp(-((X / 200) ** 2 + (Y / 200) ** 2)) + 3 * np.exp(-(((X + 14000) / 300) ** 2 + ((Y + 1800) / 300) ** 2))
        r = minimize(energy, P.ravel(), (P.shape, w, lat, tar, guide, wg), jac=True, method='L-BFGS-B', options={'maxiter': 1500, 'maxfun': 2000, 'maxcor': 20, 'ftol': 1e-11, 'gtol': 1e-9})
        P = r.x.reshape(P.shape)
        P /= np.linalg.norm(P, axis=-1, keepdims=True)
        print(f'{cols} columns: {r.fun:.4f} after {r.nit} steps', file=sys.stderr)
    return P


class Globe:
    """The same sums as src/core/globe.ts."""
    def __init__(self, P):
        # Past a pole the grid runs on down the other side.
        half = COLS // 2
        self.P = np.concatenate([np.roll(P[1:3][::-1], half, 1), P, np.roll(P[-3:-1][::-1], half, 1)])

    def at(self, x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        u, v = (x - XMIN) / STEP, (POLE - y) / STEP
        i, j = np.floor(u).astype(int), np.clip(np.floor(v).astype(int), -1, ROWS - 1)
        fu, fv = u - i, v - j
        b = lambda f: ((1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f ** 2 + 4) / 6, (-3 * f ** 3 + 3 * f ** 2 + 3 * f + 1) / 6, f ** 3 / 6)
        bu, bv, out = b(fu), b(fv), 0
        for a in range(4):
            for c in range(4):
                out = out + (bv[a] * bu[c])[..., None] * self.P[np.clip(j - 1 + a + 2, 0, ROWS + 3), (i - 1 + c) % COLS]
        return out / np.linalg.norm(out, axis=-1, keepdims=True)

    def miles(self, p, q):
        a, b = self.at(*p), self.at(*q)
        return R * math.atan2(np.linalg.norm(np.cross(a, b)), float(a @ b))

    def stretch(self, X, Y):
        """Greatest and least stretch at points, and the turning sense (below 0 where the map folds)."""
        d = 2.0
        n = self.at(X, Y)
        e = (self.at(X + d, Y) - self.at(X - d, Y)) * R / 2 / d
        s = (self.at(X, Y + d) - self.at(X, Y - d)) * R / 2 / d
        a, b, c = (e * e).sum(-1), (e * s).sum(-1), (s * s).sum(-1)
        m, q = (a + c) / 2, np.sqrt(((a - c) / 2) ** 2 + b * b)
        return np.sqrt(m + q), np.sqrt(np.maximum(m - q, 0)), (np.cross(e, s) * n).sum(-1)

    def lonlat(self, x, y):
        n = self.at(x, y)
        return np.degrees(np.arctan2(n[..., 0], n[..., 2])), np.degrees(np.arcsin(n[..., 1]))


def voyages(g, a, b):
    """Shortest sea way from a to b going east over the Aryth, and going west past Shara: miles each."""
    n = 2
    cols, rows = COLS * n, (ROWS - 1) * n + 1
    X, Y = grid(cols, rows)
    _, land = masks(cols, rows)
    P = g.at(X, Y)
    ice = (Y > 1450) | (Y < -6900)
    seas, _ = label(~land & ~ice)
    sea = seas == np.bincount(seas[seas > 0]).argmax()

    def near(p):                                 # the nearest open water to a port
        d = np.where(sea, np.hypot(X - p[0], Y - p[1]), 1e9)
        return tuple(int(v) for v in np.unravel_index(d.argmin(), d.shape))
    sa, sb = near(a), near(b)
    out = []
    for cut in (4750, -6000):                    # a meridian in the ocean not to be crossed
        wall = int((cut - XMIN) / LAP * cols)
        open_ = sea.copy()
        open_[:, [wall, wall + 1]] = False
        best, heap = {sa: 0.0}, [(0.0, sa)]
        while heap:
            d, (r, c) = heapq.heappop(heap)
            if (r, c) == sb:
                break
            if d > best[(r, c)]:
                continue
            for dr, dc in ((0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1), (1, 2), (2, 1), (-1, 2), (-2, 1), (1, -2), (2, -1), (-1, -2), (-2, -1)):
                q = (r + dr, (c + dc) % cols)
                if 0 <= q[0] < rows and open_[q]:
                    nd = d + R * np.linalg.norm(P[q] - P[r, c])
                    if nd < best.get(q, 1e9):
                        best[q] = nd
                        heapq.heappush(heap, (nd, q))
        out.append(best.get(sb, math.nan))
    return out


REPORT = """# The world on a globe

Made by `tools/globe/layout.py`. Flat book miles are laid on a globe {lap:,.0f} miles round. Not everything fits, so this is what was kept and what gave way.

**Kept**
- The Westlands from Arad Doman to the Spine: nine tenths of the ground within {core}% of its true size in every direction.
- Tar Valon near 50 degrees north (here {lat:.0f}). No book gives its latitude. This is inferred from the 1997 guide's world map, give or take 6 degrees.
- The two ice caps, round their poles.
- The Morenal Ocean, close to Jordan's width but {wide:.0f} to {wide2:.0f}% wider. His notes, as quoted by Adam Whitehead, say 3,000 modern miles, which is 2,640 book miles. Here it is {mor:,.0f} at the latitude of Caemlyn and {mor2:,.0f} at the equator.
- Seanchan, Shara's south and the Land of the Madmen: half of the ground within {far}%.

**Gave way**
- The Aryth Ocean. The same notes say 11,000 modern miles (9,680 book miles) and the 1997 guide nearly 3,000 leagues. On a globe of this size the lands leave {ary:,.0f} miles at the latitude of Caemlyn, and {ary0:,.0f} at Tar Valon's. It is still about twice as wide as the Morenal at Caemlyn's latitude, and by far the larger ocean.
- The far north. Above about y 1,000, and north of Shara and Seanchan above y 500, the Blight and the Mountains of Dhoom are drawn narrower than in the flat data. Nobody in the books has measured them.
- Shara's north for the same reason.

**Why the Seanchan came over the Aryth.** From Seandar to Falme a ship sails {east:,.0f} miles east over the Aryth. Going west, over the Morenal and round Shara, it is {west:,.0f}. These are the shortest ways over open water on this globe. They are worked out here and not in any book.
"""


def report(g):
    X, Y = grid(512, 257)
    _, land = masks(512, 257)
    hi, lo, turn = g.stretch(X, Y)
    plain = np.cos((Y - EQ) / R)
    worst = (turn / plain)[3:-3].min()
    assert worst > 0.05, f'the map folds or nearly does: {worst:.3f}'
    off = np.maximum(hi - 1, 1 - lo) * 100
    core = land & (X > -1950) & (X < 750) & (Y > -2000) & (Y < 800)
    rest = land & ((X < -9000) | (Y < -4400) | ((X > 1500) & (Y < 0)))

    def width(y, a, b):                              # of the sea between two x, at a latitude of the flat map
        row = np.abs(Y[:, 0] - y).argmin()
        xs = X[row][land[row]]
        return g.miles((xs[xs < a].max(), y), (xs[xs > b].min(), y))
    shara, seanchan = (lambda y: X[np.abs(Y[:, 0] - y).argmin()][land[np.abs(Y[:, 0] - y).argmin()]].max()), (lambda y: X[np.abs(Y[:, 0] - y).argmin()][land[np.abs(Y[:, 0] - y).argmin()]].min())
    mor = lambda y: g.miles((shara(y), y), (seanchan(y), y))
    east, west = voyages(g, places['seandar']['pos'], places['falme']['pos'])
    return REPORT.format(lap=LAP, core=math.ceil(np.percentile(off[core], 90)), far=math.ceil(np.percentile(off[rest], 50)), lat=float(g.lonlat(0, 0)[1]),
                         mor=mor(-740), mor2=mor(-3040), wide=mor(-740) / 26.4 - 100, wide2=mor(-3040) / 26.4 - 100, ary=width(-740, -8000, -6000), ary0=width(0, -8000, -6000), east=east, west=west)


if __name__ == '__main__':
    # Seanchan's place east or west is free. 50 degrees brings the Morenal near the width in Jordan's notes.
    P = solve(math.radians(50))
    dirs = [round(float(v), 6) + 0.0 for v in P.reshape(-1)]
    g = Globe(np.array(dirs).reshape(P.shape))
    (SKEL / 'globe-report.md').write_text(report(g))
    (SKEL / 'globe.json').write_text(json.dumps({'cols': COLS, 'rows': ROWS, 'dirs': dirs}, separators=(',', ':')) + '\n')
