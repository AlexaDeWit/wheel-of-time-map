"""Small islands of the open sea, worked out from a line each in world/skeleton/isles.json.

tools/solve/plates.py says where they lie and how they came about. Here each gets its shape on a grid of its own,
in true miles: a volcano is heaped up, rain wears it down, and the older it is the further it has sunk, so that the
sea stands in its valleys. An atoll is what is left of one that sank altogether: a broken ring of reef round a
lagoon. The flat map is squeezed or stretched in places to fit on the globe, so `fit` turns map miles into true ones
and every island comes out at its real size there.

  python3 tools/bake/isles.py out/isles.png [chain or island ...]     draws them, all at one scale
"""
import json
import sys
from pathlib import Path

import numpy as np
from scipy import ndimage

import curves
from noise import LAP, fbm, ridged, smooth, wrap_x
from ranges import erode

HALF = 60              # cells from the middle of an island to the edge of its grid
LEAST = 0.12           # square miles of a piece that is kept
REACH = 60.0           # miles of sea round an island that its slopes shape
# A volcano stands in deep water and has next to no shelf, unlike a continent.
SLOPES = [(-60, -19000), (-34, -13500), (-16, -9500), (-6, -3900), (-2.5, -1300), (-0.9, -320), (-0.35, -70), (0, -6)]
LAGOON = -110.0
SEEN = 0.6             # an island whose radius is a smaller share of a sample is left out: as a lone dot it would look many times its size
KINDS = ("cone", "worn", "crags", "atoll")


def seed_of(name):
    h = 2166136261
    for c in name.encode():
        h = (h ^ c) * 16777619 & 0xFFFFFFFF
    return h % 1_000_003


class Isle:
    """`radius` in true miles, `topFt`, `age` 0 to 1, `long` how many times longer than wide, `turn` in degrees."""

    def __init__(self, f):
        self.id, self.kind, self.pos = f["id"], f["type"], [float(v) for v in f["pos"]]
        self.radius, self.top = float(f["radius"]), float(f["topFt"])
        self.fit = np.array(f.get("fit", [1, 0, 0, 1]), float).reshape(2, 2)
        self.back = np.linalg.inv(self.fit)
        self.cell = 1.75 * self.radius / HALF
        self.lagoon, self.bare = None, float(f.get("bare", 0))
        self.height = self._shape(f["id"], float(f.get("age", 0.5)), float(f.get("long", 1)), np.radians(f.get("turn", 0)))
        rings = [r for r in curves.segments(self.height, -HALF * self.cell, -HALF * self.cell, self.cell)]
        self.rings = [np.vstack([r, r[:1]]) @ self.back.T + self.pos for r in rings]
        corner = HALF * self.cell * np.abs(self.back).sum(1)
        self.box = (*(self.pos - corner), *(self.pos + corner))

    def _shape(self, name, age, long, turn):
        seed, R = seed_of(name), self.radius
        g = np.arange(-HALF, HALF + 1) * self.cell
        y, x = np.meshgrid(g, g, indexing="ij")
        # Noise by place on the map would change if the island moved a little, so each has a field of its own.
        ox, oy = 50.0 * (seed % 97), 50.0 * (seed % 89)
        n = lambda size, k, **kw: fbm(x + ox, y + oy, size, self.cell, seed + k, **kw)
        u, v = x * np.cos(turn) + y * np.sin(turn), y * np.cos(turn) - x * np.sin(turn)
        far = np.hypot(u / np.sqrt(long), v * np.sqrt(long))
        rng = np.random.default_rng(seed)
        if self.kind == "atoll":
            return self._atoll(x, y, far, n, rng, age)
        d = far / R + 0.20 * n(1.5 * R, 1) + 0.05 * n(0.5 * R, 2)
        for _ in range(int(rng.integers(0, 3))):       # a younger volcano grown onto its flank
            a, off, size = rng.uniform(0, 2 * np.pi), rng.uniform(0.45, 0.8), rng.uniform(0.35, 0.6)
            cu, cv = R * off * np.cos(a) * np.sqrt(long), R * off * np.sin(a) / np.sqrt(long)
            d = np.minimum(d, np.hypot(u - cu, v - cv) / (R * size) * (1 + 0.15 * n(R, 3)) + (1 - size) * 0.35)
        cone = np.clip(1.25 - d, 0, None)
        cone = cone ** (1.45 if self.kind == "cone" else 1.0)
        if self.kind == "crags":                       # the tops of a mountain country that the sea covered
            cone = cone * (0.35 + 1.3 * ridged(x + ox, y + oy, 0.9 * R, self.cell, seed + 4))
        up = np.where(d < 1.25, cone, 0)
        hard = np.exp(0.7 * n(0.9 * R, 5))
        worn = ndimage.gaussian_filter(erode(up, hard, np.full(up.shape, np.nan), 14, 0.5, 26 * up), 1.0)
        worn = worn / max(np.percentile(worn[up > 0.5 * up.max()], 97), 1e-6)
        fresh = cone / cone.max()
        wear = 0.25 + 0.75 * age
        z = fresh * (1 - wear) + worn * wear * np.maximum(fresh, 0.15) ** 0.35
        z = z / z.max()
        sunk = 0.10 + 0.20 * age                       # how much of it the sea has taken
        z = np.where(up > 0, (z - sunk) / (1 - sunk), -sunk)
        if self.kind == "cone" and age < 0.5:          # a crater
            r, c = np.unravel_index(np.argmax(z), z.shape)
            hole = np.exp(-(np.hypot(x - g[c], y - g[r]) / (0.07 * R + 0.06)) ** 2)
            z = z - 0.13 * hole
        return self._tidy(z * self.top)

    def _atoll(self, x, y, far, n, rng, age):
        R = self.radius
        edge = far - R * (0.92 + 0.38 * n(1.7 * R, 1) + 0.10 * n(0.6 * R, 2))   # 0 along the middle of the reef
        wind = rng.uniform(0, 2 * np.pi)
        a = np.arctan2(y, x)
        # More of the reef stands dry on the side that storms throw rubble on.
        wide = np.clip(0.13 + 0.035 * R, 0.2, 0.42)
        dry = 0.35 + 0.35 * np.cos(a - wind) + 1.3 * n(0.55 * R, 3) - 0.35 * age
        z = np.where(dry > 0, 1, -1) * np.minimum(np.abs(dry) * 2.5, 1) * wide - np.abs(edge) * np.where(dry > 0, 1, 0)
        z = np.clip(z / wide, -1, 1) * self.top
        self.lagoon = -edge.astype(np.float32)           # above 0 inside
        return self._tidy(z)

    def _tidy(self, z):
        land, count = ndimage.label(z > 0)
        size = ndimage.sum_labels(z > 0, land, np.arange(count + 1)) * self.cell ** 2
        size[0] = 0
        keep = size >= min(LEAST, size.max())
        return np.where((z > 0) & ~keep[land], -1.0, z).astype(np.float32)

    def read(self, x, y, grid):
        """A grid of this island at points of the map, already near it."""
        at = np.stack([wrap_x(x - self.pos[0] - 6000.0) + 6000.0, y - self.pos[1]])
        u, v = self.fit @ at
        return ndimage.map_coordinates(grid, np.stack([v, u]) / self.cell + HALF, order=1, mode="nearest")

    def near(self, x, y, room=0.0):
        """Which points lie in its box, on any lap."""
        x0, y0, x1, y1 = self.box
        dx = np.abs((x - self.pos[0] + LAP / 2) % LAP - LAP / 2)
        return np.flatnonzero((dx < (x1 - x0) / 2 + room) & (y > y0 - room) & (y < y1 + room))


class Isles:
    def __init__(self, records):
        self.all = [Isle(f) for f in records]
        self.sets = {}

    def _rings(self, step):
        """The shores of all islands that samples so far apart can show."""
        seen = [i for i in self.all if i.radius >= SEEN * step]
        if len(seen) not in self.sets:  # which ones follows from how many, since the biggest are seen first
            self.sets[len(seen)] = curves.Rings([r for i in seen for r in i.rings], REACH) if seen else None
        return self.sets[len(seen)]

    def _by(self, x, y, step, room=0.0):
        """Each island that some of the points are near, with those points."""
        x0, x1, y0, y1 = x.min(), x.max(), y.min(), y.max()
        for i in self.all:
            if i.radius < SEEN * step:
                continue
            a, b, c, d = i.box
            if b - room > y1 or d + room < y0 or not any(a + k - room < x1 and c + k + room > x0 for k in (-LAP, 0, LAP)):
                continue
            at = i.near(x, y, room)
            if len(at):
                yield i, at

    def shore(self, x, y, step):
        """Miles to the nearest shore of an island, below 0 at sea, and -REACH where none is near."""
        out = np.full(len(x), -REACH)
        if not self.all or not len(x):
            return out
        for i, at in self._by(x, y, step):
            dry = np.zeros(len(at), bool)
            for r in i.rings:
                dx = np.round((i.pos[0] - x[at]) / LAP) * LAP
                dry ^= curves.in_ring(r, x[at] + dx, y[at])
            out[at[dry]] = REACH
        q = self._rings(step)
        q = q and q.track.query(x, y)
        if q is not None:
            out[q[0]] = np.sign(out[q[0]]) * np.minimum(q[1], REACH)
        return out

    def feet(self, x, y, step):
        """Height of the land, nan where there is none, whether a point lies in a lagoon, and how bare the land is."""
        h, lagoon, bare = np.full(len(x), np.nan), np.zeros(len(x), bool), np.zeros(len(x))
        if len(x):
            for i, at in self._by(x, y, step):
                got = i.read(x[at], y[at], i.height)
                h[at] = np.where(np.isnan(h[at]), got, np.fmax(h[at], got))
                bare[at] = np.maximum(bare[at], i.bare)
                if i.lagoon is not None:
                    lagoon[at] |= i.read(x[at], y[at], i.lagoon) > 0
        return h, lagoon, bare

    def touches(self, x0, y0, x1, y1):
        return any(i.box[0] + k < x1 and i.box[2] + k > x0 and i.box[1] < y1 and i.box[3] > y0 for i in self.all for k in (-LAP, 0, LAP))


def sheet(path, records, scale=14):
    """All of them side by side, at `scale` dots a mile."""
    from PIL import Image, ImageDraw
    isles = sorted((Isle(f) for f in records), key=lambda i: -i.radius)
    wide = 1800
    im = Image.new("RGB", (wide, 12000), (52, 84, 112))
    draw = ImageDraw.Draw(im)
    x = y = low = 0
    for i in isles:
        size = int((2 * HALF + 1) * i.cell * scale)
        if x + size > wide:
            x, y = 0, y + low
            low = 0
        h = ndimage.zoom(i.height, size / i.height.shape[0], order=1)
        gy, gx = np.gradient(h, i.cell * i.height.shape[0] / h.shape[0] * 6000)
        light = np.clip(0.75 - 2.2 * gx + 2.2 * gy, 0.25, 1.25)
        t = np.clip(h / 4000, 0, 1)[..., None]
        px = (np.array([196, 190, 130]) * (1 - t) + np.array([120, 104, 92]) * t) * light[..., None]
        sea = np.array([52, 84, 112])
        if i.lagoon is not None:
            inner = (ndimage.zoom(i.lagoon, size / i.height.shape[0], order=1) > 0)[..., None]
            sea = sea * (1 - inner) + np.array([104, 168, 176]) * inner
        px = np.where(h[..., None] > 0, px, sea)
        im.paste(Image.fromarray(px.clip(0, 255).astype(np.uint8)[::-1]), (x, y))
        draw.text((x + 3, y + 3), f"{i.id} {2 * i.radius:.0f} mi", fill="white")
        x, low = x + size, max(low, size)
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    im.crop((0, 0, wide, y + low)).save(path)


if __name__ == "__main__":
    told = json.loads((Path(__file__).resolve().parents[2] / "world/skeleton/isles.json").read_text())["isles"]
    pick = sys.argv[2:]
    sheet(sys.argv[1], [f for f in told if not pick or f["id"] in pick or f["chain"] in pick])
