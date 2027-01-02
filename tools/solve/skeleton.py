#!/usr/bin/env python3
"""Assemble world/skeleton from the merged research, the solved positions and design.py.

Writes geometry.json (input to the bake), places.json, lines.json, regions.json and
meta.json. It then checks them, and exits with an error if something is out of place.

  python3 tools/solve/skeleton.py [--dir world/skeleton]
"""
import argparse
import hashlib
import json
import math
import pathlib
import sys

import numpy as np
from scipy.interpolate import CubicSpline
from scipy.spatial import Voronoi

import design as D

COMPASS = "N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW".split()
ROOT = pathlib.Path(__file__).resolve().parents[2]
LAP = 21900
ISLES = json.loads((ROOT / "world/isles.json").read_text())
MOVED_ERR = 60                                      # miles, for a spot set by hand inside what the text allows
EQUATOR = -3040
POLES = (EQUATOR - LAP / 4, EQUATOR + LAP / 4)
X0, X1 = -LAP / 2 - 6000, LAP / 2 - 6000            # one lap that keeps every continent in one piece
ROAD_WIDTH = {1: .012, 2: .01, 3: .008, 4: .005, 5: .003}


# For cards, when a spot is worked out from distances. Several wordings, as visitors meet hundreds of them. {} is miles.
REASONED = ("We worked this out from what is said of the country around it, and could be {} miles out.",
            "The books tell of its surroundings, and we reasoned from those. Allow {} miles either way.",
            "What lies around it is told, and from that we estimated the spot. It may be off by {} miles.")


def where(f):
    """"in Andor", "on Aile Jafar", "in the Aiel Waste"."""
    article = "" if f["type"] in ("nation", "former-nation", "continent", "island-group", "forest") else "the "
    return ("on " if f["type"] in ("island-group", "other") else "in ") + article + f["name"]


def rnd(key):
    return np.random.default_rng(int.from_bytes(hashlib.sha256(key.encode()).digest()[:8], "big"))


def r1(p, n=2):
    return [round(float(v), n) for v in p]


def lake_round(c, isle):
    """The shore of a lake with an island in it, in one ring: round the outside, in and out along the spits that the bridges start
    from, and then from the end of the first spit straight over to the island, round that, and back the same way. That way over has no
    width, so an even-odd test finds water on both sides of it. A bridge lies over it. See world/isles.json."""
    def ground(points, along=90, wave=.012, key="shore"):
        h, r = np.asarray(points, float).T
        at = np.linspace(0, 360, along * 4, endpoint=False)
        r = CubicSpline([*h, h[0] + 360], [*r, r[0]], bc_type="periodic")((at - h[0]) % 360 + h[0])
        g = rnd(f"{isle['lake']} {key}")
        for n in (5, 9, 14, 23, 37):
            r = r + r * wave * g.uniform(.5, 1) / (n / 5) ** .6 * np.sin(np.radians(n * at) + g.uniform(0, 7))
        return at, r

    def spot(heading, miles, aside=0.):
        a = math.radians(heading)
        return r1((c[0] + miles * math.sin(a) + aside * math.cos(a), c[1] + miles * math.cos(a) - aside * math.sin(a)), 3)
    tip_at = (isle["radiusFt"] + 40 + isle["longFt"] - 220) / 6000
    tip, root = (isle["spit"][k] / 6000 for k in ("tipFt", "rootFt"))
    at, far = ground(isle["shore"])
    ways = [b["heading"] for b in isle["bridges"]]
    turn = lambda a, b: (a - b + 180) % 360 - 180
    ring = []
    for n, way in enumerate(ways):
        end = float(np.interp(way, at, far, period=360))
        half = lambda m: tip + (root - tip) * min(1, max(0, (m - tip_at) / (end - tip_at))) ** 1.6
        out = np.linspace(tip_at + .03, end - .12, 7)
        first = [spot(way, m, -half(m)) for m in out[::-1]] + [spot(way, tip_at, -tip * .8)]
        last = [spot(way, tip_at, tip * .8)] + [spot(way, m, half(m)) for m in out]
        if n == 0:  # the way over to the island and back
            h, r = np.asarray(isle["wall"], float).T
            around = np.linspace(360, 0, 181)
            island = [spot(a, (isle["radiusFt"] * float(np.interp(a, h, r, period=360)) + isle["strandFt"]) / 6000) for a in around]
            first += [spot(way, tip_at), *island, spot(way, tip_at)]
        ring += first + last
        until = ways[(n + 1) % len(ways)]
        span = (until - way) % 360
        root_at = math.degrees(math.atan2(root + .1, end))
        ring += [spot(a, r) for a, r in sorted(((a, r) for a, r in zip(at, far) if root_at < (a - way) % 360 < span - root_at), key=lambda p: (p[0] - way) % 360)]
    return ring


def inside(p, ring):
    a = np.asarray(ring, float)
    b = np.roll(a, -1, 0)
    up = (a[:, 1] > p[1]) != (b[:, 1] > p[1])
    a, b = a[up], b[up]
    return bool(((a[:, 0] + (p[1] - a[:, 1]) * (b[:, 0] - a[:, 0]) / (b[:, 1] - a[:, 1])) > p[0]).sum() % 2) if len(a) else False


def to_path(p, path, closed=False):
    """Distance from p to a polyline."""
    p = p[:2]
    a = np.asarray([q[:2] for q in path], float)
    if len(a) == 1:
        return math.dist(p, a[0])
    b = np.roll(a, -1, 0) if closed else a[1:]
    a = a if closed else a[:-1]
    e = b - a
    t = np.clip(((np.asarray(p) - a) * e).sum(1) / np.maximum((e * e).sum(1), 1e-12), 0, 1)
    return float(np.sqrt(((a + e * t[:, None] - p) ** 2).sum(1)).min())


def nearest(p, ring):
    a = np.asarray(ring, float)
    e = np.roll(a, -1, 0) - a
    t = np.clip(((np.asarray(p) - a) * e).sum(1) / np.maximum((e * e).sum(1), 1e-12), 0, 1)
    c = a + e * t[:, None]
    return c[((c - p) ** 2).sum(1).argmin()]


def crossings(path, ring):
    """How often a polyline crosses the outline of a ring."""
    def side(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    n = 0
    for p, q in zip(path, path[1:]):
        for a, b in zip(ring, ring[1:] + ring[:1]):
            n += side(p, q, a) * side(p, q, b) < 0 and side(a, b, p) * side(a, b, q) < 0
    return n


def centroid(ring):
    a = np.asarray(ring, float)
    b = np.roll(a, -1, 0)
    c = a[:, 0] * b[:, 1] - b[:, 0] * a[:, 1]
    s = c.sum()
    return ((a + b) * c[:, None]).sum(0) / (3 * s) if abs(s) > 1e-9 else a.mean(0)


def label(ring):
    """A point well inside the ring and the angle of its long axis."""
    a = np.asarray(ring, float)
    lo, hi = a.min(0), a.max(0)
    best, at = -1, centroid(ring)
    for x in np.linspace(lo[0], hi[0], 14):
        for y in np.linspace(lo[1], hi[1], 14):
            if inside((x, y), ring):
                d = to_path((x, y), ring, True)
                if d > best:
                    best, at = d, (x, y)
    _, v = np.linalg.eigh(np.cov((a - a.mean(0)).T))
    ang = math.degrees(math.atan2(v[1, 1], v[0, 1]))
    ang = (ang + 90) % 180 - 90
    return r1(at, 1), round(max(-60, min(60, ang)))


def label_near(ring, capital, others):
    """Where a nation's name goes: inside its borders, by its capital, yet clear of the capital's own name, which
    stands above its dot. Distances are shares of the reach that src/layers/labels sizes the name by."""
    a = np.asarray(ring, float)
    lo, hi = a.min(0), a.max(0)
    best, at = -math.inf, capital
    for x in np.linspace(lo[0], hi[0], 60):
        for y in np.linspace(lo[1], hi[1], 60):
            if not inside((x, y), ring):
                continue
            reach = np.hypot(*(a - (x, y)).T).mean()
            dx, dy = (x - capital[0]) / reach, (y - capital[1]) / reach
            short = min(max(0, 0.13 + dy), max(0, 0.35 - dy), max(0, 0.75 - abs(dx)))  # south, north or beside: how far from clear
            crowd = sum(max(0, 0.3 - math.hypot((x - q[0]) / reach / 2, (y - q[1]) / reach)) for q in others)
            edge = min(0.3, to_path((x, y), ring, True) / reach)
            score = edge - 4 * max(0, 0.12 - edge) - math.hypot(dx, dy) - 6 * short - 1.5 * max(0, 0.2 - abs(dy)) - crowd
            if score > best:
                best, at = score, (x, y)
    return r1(at, 1)


class Skeleton:
    def __init__(self, merged, solved, spread=None):
        self.kept = spread or {}
        self.f = {x["id"]: x for x in merged["features"]}
        self.s = solved["features"]
        self.pos = {i: list(v["pos"]) for i, v in self.s.items() if self.f[i]["kind"] == "place"}
        self.moved = set()
        for i, (p, *_) in D.MOVE.items():
            self.pos[i] = list(map(float, p))
            self.moved.add(i)
        self.geometry, self.lines, self.regions, self.places = [], [], [], []
        self.land, self.rings = [], {}
        self.build()

    # ---- helpers
    def at(self, p):
        """Resolve P(id, dx, dy, *rest) or [x, y, *rest]."""
        if isinstance(p, str):
            return list(self.pos[p])
        if isinstance(p[0], str):
            x, y = self.pos[p[0]] if p[0] in self.pos else self.s[p[0]]["pos"]
            return [x + (p[1] if len(p) > 1 else 0), y + (p[2] if len(p) > 2 else 0), *p[3:]]
        return list(p)

    def path(self, items):
        return [r1(self.at(p), 3) for p in items]

    def confidence(self, i, drawn=True):
        """The course is a guess even where the feature itself is well attested."""
        f = self.f.get(i)
        c = f["confidence"] if f else "low"
        return {"high": "medium"}.get(c, c) if drawn else c

    def geo(self, i, kind, **k):
        src = i if i in self.f else k.get("part_of")
        o = {"id": i, "kind": kind, "confidence": self.confidence(src), **k}
        self.geometry.append(o)
        return o

    # ---- build
    def build(self):
        self.build_land()
        self.ashore()
        self.build_relief()
        self.build_water()
        self.build_areas()
        self.build_regions()
        self.spread()
        self.build_ground()
        self.build_places()
        self.build_lines()

    def build_land(self):
        main = self.path(D.MAINLAND)
        self.add_land("westlands", main)
        for i in D.LAND_FROM:
            self.add_land(i, [r1(p) for p in D.REDRAWN[i]])
        for i, (c, rx, ry, tilt) in D.ISLANDS.items():
            x, y = self.at(c)
            g, t = rnd(i), math.radians(tilt)
            ring = []
            for k in range(14):
                a, w = 2 * math.pi * k / 14, 1 + g.uniform(-.2, .2)
                u, v = rx * w * math.cos(a), ry * w * math.sin(a)
                ring.append(r1((x + u * math.cos(t) - v * math.sin(t), y + u * math.sin(t) + v * math.cos(t))))
            base = i.rsplit("-", 1)[0] if i[-1].isdigit() else i
            self.add_land(i, ring, base if base in self.f else {"finger-rock": "windbiters-finger"}.get(base, "mountains-of-dhoom"))
        for i, (pole, edge) in D.ICE.items():
            xs, ys = np.array(edge, float).T
            edge = edge if len(edge) > 2 else [[x, np.interp(x, xs, ys)] for x in np.linspace(X0, X1, 12)]
            ring = [[x, pole] for x in np.linspace(X0, X1, 12)] + edge[::-1]
            self.add_land(i, [r1(p) for p in ring])

    def add_land(self, i, ring, part_of=None):
        self.land.append((i, ring))
        self.geo(i, "land", ring=ring, **({"part_of": part_of} if part_of else {}))

    def ashore(self):
        """Ports solved a little out to sea go to the nearest shore."""
        self.nudged = set()
        for i, p in self.pos.items():
            if self.s[i].get("loose") or i in self.moved or self.on_land(p):
                continue
            q, _, ring = min(((nearest(p, r), to_path(p, r, True), r) for _, r in self.land), key=lambda t: t[1])
            if math.dist(p, q) < 2 * self.s[i]["posErr"]:
                step = (np.asarray(q) - p) / max(math.dist(p, q), 1e-9)
                self.pos[i] = r1(next((q + step * k for k in (3, 6, 12, 25) if inside(q + step * k, ring)), p))
                self.nudged.add(i)

    def on_land(self, p):
        return next((i for i, r in self.land if inside(p, r)), None)

    def build_relief(self):
        for i, pts in D.RANGES.items():
            if isinstance(pts[0], tuple) and str(pts[0][0]).startswith("nodes:"):
                k, *shape = pts[0]
                path = [r1((*p, *shape)) for p in self.s[k[6:]]["points"]]
            else:
                path = [r1(p) for p in pts]
            f = self.f.get(i)
            hills = i.endswith("-hills") or (f and f["type"] == "hills")
            more = {} if f else {"note": D.RANGE_NOTES[i]}
            if not hills and (much := D.SPURS_OF.get(i, D.SPURS)):
                more["spurs"] = list(much) if isinstance(much, tuple) else [much, much]
            if i in D.BARE:
                more["bare"] = [{"pos": p, "miles": r} for p, r in D.BARE[i]]
            self.geo(i, "range", type="hills" if hills else "mountains", path=path, **more)
        for i, (h, r) in D.PEAKS.items():
            self.geo(i, "peak", pos=r1(self.pos[i]), elevFt=h, radiusMiles=r)
        for k, (x, y, h, r) in enumerate(D.VOLCANOES):
            self.geo(f"mad-lands-volcano-{k + 1}", "peak", pos=[x, y], elevFt=h, radiusMiles=r, part_of="land-of-the-madmen",
                     note="The land has many active volcanoes. How many and where is a guess.")
        for i, (h, r) in D.PASSES.items():
            self.geo(i, "pass", pos=r1(self.pos[i]), elevFt=h, radiusMiles=r, **({"path": D.PASS_PATHS[i]} if i in D.PASS_PATHS else {}))
        for n, h, e, ring in D.UPLANDS:
            self.geo(n, "upland", ring=ring, elevFt=h, edgeMiles=e, guess=1)
        for i, (drop, pts) in D.CLIFFS.items():
            path = self.path(pts)
            self.geo(i, "cliff", path=path[::-1] if i in D.CLIFF_FLIP else path, dropFt=drop)
        mid, half, depth = D.RIFT
        a = np.asarray(mid, float)
        t = np.gradient(a, axis=0)
        n = np.stack([t[:, 1], -t[:, 0]], 1) / np.linalg.norm(t, axis=1)[:, None]     # right of travel, going south: west
        self.geo("great-rift", "cliff", path=[r1(p) for p in a - n * half], dropFt=depth, side="east rim")
        self.geo("great-rift", "cliff", path=[r1(p) for p in (a + n * half)[::-1]], dropFt=depth, side="west rim")

    def build_water(self):
        self.river = {}
        for i, (into, pts) in D.RIVERS.items():
            path = self.path(pts)
            self.river[i] = path
            part = None if i in self.f else "river-erinin" if "erinin" in i else "fingers-of-dragon"
            self.geo(i, "river", path=path, **({"into": into} if into else {}), **({"part_of": part} if part else {}))
        for i, (c, rx, ry, tilt) in D.LAKES.items():
            self.lake(i, self.at(c), rx, ry, tilt)
        c, spread, n = D.THOUSAND_LAKES
        x, y = self.at(c)
        g = rnd("thousand-lakes")
        for k in range(n):
            a, d = k * 2.39996, spread * math.sqrt((k + .5) / n)
            self.lake(f"thousand-lakes-{k + 1}", (x + 1.5 * d * math.cos(a), y + .6 * d * math.sin(a)), g.uniform(1.5, 4.5), g.uniform(1, 2.2), g.uniform(0, 180), "thousand-lakes")

        self.city_lakes()
        for i, isle in ISLES.items():
            self.geo(isle["lake"], "lake", ring=lake_round(self.pos[i], isle), exact=True)

    def city_lakes(self):
        """The small lakes of Malkier, "like beads on strings": those in its city, and the strings that lead out from it."""
        x, y = self.pos["seven-towers"]
        g, n = rnd("lake-strings"), D.THOUSAND_LAKES[2]
        taken = [(*np.mean(r["ring"], 0), max(math.dist(p, np.mean(r["ring"], 0)) for p in r["ring"])) for r in self.geometry if r.get("part_of") == "thousand-lakes"]

        def add(c, rx, ry, tilt, level=None):
            nonlocal n
            n += 1
            self.lake(f"thousand-lakes-{n}", c, rx, ry, tilt, "thousand-lakes", 18, .1, level)
        for e, north, rx, ry, tilt in D.CITY_LAKES:
            add((x + e / 6000, y + north / 6000), rx / 6000, ry / 6000, tilt, 1298)  # a city lies level, and so does the water in it
        for (a, b, c), many in D.LAKE_STRINGS:
            for k in range(many):
                t = (k + .5 + g.uniform(-.25, .25)) / many
                p = [(1 - t) ** 2 * a[j] + 2 * t * (1 - t) * b[j] + t * t * c[j] + g.uniform(-.25, .25) * (.3 + t) for j in (0, 1)]
                rx = g.uniform(.15, .32) + .5 * t * g.uniform(0, 1)
                q = (x + p[0], y + p[1])
                if math.hypot(*p) < 1.15 + rx or any(math.dist(q, o[:2]) < o[2] + rx * 1.1 + .1 for o in taken):
                    continue
                taken.append((*q, rx * 1.1))
                add(q, rx, rx * g.uniform(.45, .8), g.uniform(0, 180))

    def lake(self, i, c, rx, ry, tilt, part_of=None, corners=10, rough=.2, level=None):
        g, t = rnd(i), math.radians(tilt)
        ring = []
        for k in range(corners):
            a, w = 2 * math.pi * k / corners, 1 + g.uniform(-rough, rough)
            u, v = rx * w * math.cos(a), ry * w * math.sin(a)
            ring.append(r1((c[0] + u * math.cos(t) - v * math.sin(t), c[1] + u * math.sin(t) + v * math.cos(t)), 3))
        self.geo(i, "lake", ring=ring, **({"part_of": part_of} if part_of else {}), **({"elevFt": level} if level else {}))

    def build_areas(self):
        pts, owner = [], []
        for a, (_, seeds) in D.AREAS.items():
            pts += seeds
            owner += [a] * len(seeds)
        for s in D.SEA_SEEDS:
            pts.append(s)
            owner.append(D.LAST_AREA[0])
        self.seeds, self.owner = np.asarray(pts, float), owner
        far = 60000
        v = Voronoi(np.vstack([self.seeds, [[far, 0], [-far, 0], [0, far], [0, -far]]]))
        edges = {}
        for (a, b), (i, j) in zip(v.ridge_points, v.ridge_vertices):
            oa, ob = (owner[k] if k < len(owner) else None for k in (a, b))
            if oa == ob or i < 0 or j < 0:
                continue
            for k, o in ((a, oa), (b, ob)):
                if o:
                    p, q, c = v.vertices[i], v.vertices[j], v.points[k]
                    left = (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]) > 0
                    edges.setdefault(o, []).append((i, j) if left else (j, i))
        self.areas = []
        self.split = {}
        for a, (name, _) in D.AREAS.items():
            nxt = {}
            for i, j in edges[a]:
                nxt.setdefault(i, []).append(j)
            rings = []
            while nxt:
                start = i = next(iter(nxt))
                ring = []
                while True:
                    ring.append(i)
                    js = nxt[i]
                    j = js.pop()
                    if not js:
                        del nxt[i]
                    i = j
                    if i == start:
                        break
                rings.append([r1(v.vertices[k], 1) for k in ring])
            rings.sort(key=lambda r: -abs(area(r)))
            self.split[a] = len(rings)
            self.areas.append({"id": a, "name": name, "ring": rings[0], "level": 0, "maxZoom": 4, "improved": []})
        self.areas.append({"id": D.LAST_AREA[0], "name": D.LAST_AREA[1], "level": 0, "maxZoom": 4, "improved": [],
                           "ring": [[X0, POLES[0]], [X1, POLES[0]], [X1, POLES[1]], [X0, POLES[1]]]})

    def area_of(self, p):
        return next(a["id"] for a in self.areas if inside(p, a["ring"]) or a is self.areas[-1])

    def build_regions(self):
        for i, f in sorted(self.f.items()):
            if i in D.LEFT_OUT or f["kind"] not in ("region", "range"):
                continue
            rings = []
            if i in D.REGIONS:
                rings = [self.path(D.REGIONS[i])]
            elif f["kind"] == "region":
                pts = self.s.get(i, {}).get("points")
                lands = [r for n, r in self.land if n == i or n.rsplit("-", 1)[0] == i]
                if i in D.LAND_FROM or i in D.ICE or lands and f["type"] == "island-group":
                    rings = lands
                elif i == "thousand-lakes":
                    rings = [g["ring"] for g in self.geometry if g["id"].startswith("thousand-lakes")]
                elif i in D.LAKES or any(i == isle["lake"] for isle in ISLES.values()):
                    rings = [g["ring"] for g in self.geometry if g["id"] == i]
                elif pts and len(pts) > 2 and i != "seanchan-dividing-channel":
                    meet, field = self.river["river-mora"][-1][:2], self.pos["field-of-merrilor"]
                    rings = [[meet if math.dist(p, field) < 10 else r1(p) for p in pts]]
            else:
                rings = [band(self.range_path(i))] if self.range_path(i) else []
            if rings:
                at, ang = label(rings[0])
                if len(rings) > 1 and (f["type"] == "island-group" or i == "thousand-lakes"):
                    at = r1(np.mean([centroid(r) for r in (rings[:D.THOUSAND_LAKES[2]] if i == "thousand-lakes" else rings)], 0), 1)
            elif i in D.LABEL_ONLY:
                at, ang = D.LABEL_ONLY[i], 0
            elif i == "seanchan-dividing-channel":
                p = self.s[i]["points"]
                at, ang = r1(p[len(p) // 2], 1), 60
            else:
                raise SystemExit(f"region {i} is neither drawn nor listed in LEFT_OUT")
            if i in D.LAND_FROM + list(D.ICE):
                ang = 0
            self.rings[i] = rings
            self.regions.append({"id": i, "name": f["name"], "type": f["type"], "importance": f.get("importance", 4), "rings": rings, "labelAt": at, "labelAngleDeg": ang,
                                 "look": f.get("look") or f.get("terrain") or "", "confidence": self.confidence(i), "stated": bool(f["stated"]), "src": sources(f),
                                 **({"fills": D.REGION_FILLS[i]} if i in D.REGION_FILLS else {})})

        # Nations last, clear of the other names.
        near = [self.pos[j] for j, g in self.f.items() if j in self.pos and j not in {*D.CAPITAL.values(), *D.LEFT_OUT} and g.get("importance", 5) <= 2]
        near += [r["labelAt"] for r in self.regions if r["id"] not in D.CAPITAL and r["importance"] <= 4]
        for r in self.regions:
            if r["id"] in D.CAPITAL:
                r["labelAt"], r["labelAngleDeg"] = D.NAME_AT.get(r["id"]) or label_near(r["rings"][0], self.pos[D.CAPITAL[r["id"]]], near), 0  # level, like the city's own name

    def range_path(self, i):
        g = next((g for g in self.geometry if g["id"] == i and g["kind"] == "range"), None)
        return g and g["path"]

    # ---- places known only by their country
    def spread(self):
        """Set them down inside it, on land, clear of rivers and of each other. A guess, with an error to match."""
        self.guess = {}
        loose = [i for i, v in self.s.items() if v.get("loose") and i in self.pos and i not in self.moved]
        homes = {}
        for i in loose:
            homes.setdefault(self.home(i), []).append(i)
        taken = [p for i, p in self.pos.items() if i not in loose] + [self.kept[i] for i in loose if i in self.kept]
        for home, ids in sorted(homes.items()):
            rings = self.rings_for(home)
            if not rings:
                raise SystemExit(f"nowhere to spread {ids} in {home}")
            a = np.vstack([np.asarray(r) for r in rings])
            lo, hi = a.min(0), a.max(0)
            size = math.sqrt(sum(abs(area(r)) for r in rings))
            for i in sorted(ids):
                size_err = round(size / 2)
                old = self.kept.get(i)  # a published guess stays put for as long as it still fits
                if old and any(inside(old, r) for r in rings) and self.on_land(old):
                    self.pos[i], self.guess[i] = old, size_err
                    taken.append(old)
                    continue
                g, best, score = rnd(i), None, -1e9
                kind, name = self.f[i]["type"], home
                for _ in range(500):
                    p = lo + g.random(2) * (hi - lo)
                    if not any(inside(p, r) for r in rings) or not self.on_land(p):
                        continue
                    ring = next(r for n, r in self.land if n == self.on_land(p))
                    if to_path(p, ring, True) < min(6, size / 30):
                        continue
                    near = min(math.dist(p, q) for q in taken)
                    steep = max((h * max(0, 1 - to_path(p, [q[:2] for q in path]) / path[0][3]) for path, h in self.heights()), default=0)
                    s = min(near, size / 4) / size * 4 + g.random() * .3
                    if kind not in ("stedding", "pass", "peak", "fortress") and home not in ("spine-of-the-world", "mountains-of-mist"):
                        s -= 2 * steep
                    if s > score:
                        best, score = p, s
                if best is None:
                    raise SystemExit(f"no room for {i} in {home}")
                self.pos[i] = r1(best, 1)
                self.guess[i] = size_err
                taken.append(self.pos[i])

    def heights(self):
        if not hasattr(self, "_h"):
            self._h = [(g["path"], 1) for g in self.geometry if g["kind"] == "range" and g["type"] == "mountains"]
        return self._h

    def home(self, i):
        f = self.f[i]
        for r in f.get("rel") or []:
            if r["how"] == "in" and isinstance(r["to"], str) and r["to"] in self.rings:
                return r["to"]
        return f["region"]

    def rings_for(self, i):
        if i == "seanchan":
            return self.rings["seanchan-south"]
        if i in self.rings and self.rings[i]:
            return self.rings[i]
        return None

    def build_ground(self):
        for n, biome, trees, edge, ring in D.GROUND:
            ring = self.rings[ring][0] if isinstance(ring, str) else ring
            sourced = n if n in self.f else None
            self.geo(n, "ground", ring=ring, biome=biome, trees=trees, edgeMiles=edge,
                     **({"relief": D.RELIEF[n][0]} if n in D.RELIEF else {}), **({} if sourced else {"guess": .6}))
        for i in D.ICE:
            self.geo(i, "ground", ring=dict(self.land)[i], biome="Ice", trees=0, edgeMiles=30)
        for i, f in sorted(self.f.items()):
            # A stedding keeps its wood, whatever grows round it. How far that reaches is a guess.
            if f["type"] != "stedding" or i in D.LEFT_OUT or self.f.get(f.get("region"), {}).get("type") == "blight":
                continue
            g, lived, (x, y) = rnd(f"{i} wood"), f.get("status") == "inhabited", self.pos[i]
            far = D.WOOD_MILES.get(i, 4.6 if lived else 3)
            ring = [r1([x + far * k * math.cos(a), y + far * k * math.sin(a)]) for a, k in ((n * math.pi / 6, .86 + .28 * g.random()) for n in range(12))]
            self.geo(f"{i}-wood", "ground", ring=ring, biome="Forest", trees=.85 if lived else .7, edgeMiles=.4 if i in D.WOOD_MILES else 1, guess=.6)

    # ---- world.json parts
    def culture(self, i):
        f = self.f[i]
        if f["type"] == "stedding":
            return "ogier"
        if i in D.CULTURE_OF:
            return D.CULTURE_OF[i]
        r, seen = i, set()
        while r and r not in seen:
            if r in D.CULTURE:
                return D.CULTURE[r]
            seen.add(r)
            r = self.f.get(r, {}).get("region")
        return "generic"

    def build_places(self):
        for i in sorted(self.pos):
            f, s = self.f[i], self.s[i]
            if i in D.LEFT_OUT:
                continue
            err = self.guess.get(i) or max(s["posErr"], 0 if i in ("tar-valon", "white-tower") else 1)
            if i in self.moved:  # the reason narrows it down more than the solver knew
                err = min(err, *D.MOVE[i][2:] or [MOVED_ERR])
            p = {"id": i, "name": f["name"], "aliases": f.get("aliases", []), "type": f["type"], "region": f.get("region"), "pos": r1(self.pos[i]), "posErr": err,
                 "area": self.area_of(self.pos[i]), "importance": f.get("importance", 5), "status": f.get("status", "unknown"), "culture": self.culture(i),
                 "look": f.get("look", ""), "terrain": f.get("terrain", ""), "confidence": f["confidence"], "stated": bool(f["stated"]), "src": sources(f), "fills": []}
            if i in D.LANDMARK:
                p["landmark"] = D.LANDMARK[i]
            if i in self.guess:
                p["fills"].append({"what": "Its exact spot", "why": f"The books say that it is {where(self.f[self.home(i)])}, and no more than that.", "basis": "guess", "src": []})
            elif i in self.moved:
                p["fills"].append({"what": "Its exact spot", "why": D.MOVE[i][1], "basis": "guess", "src": []})
            elif f.get("position") == "guess" or err >= 50 or i in self.nudged:
                p["fills"].append({"what": "Its exact spot", "why": REASONED[len(i) % len(REASONED)].format(round(err)),
                                   "basis": "guess" if f.get("position") == "guess" or err >= 300 else "inferred", "src": []})
            p["fills"] += [{"what": what, "why": why, "basis": "history" if src else "guess", "src": [src] if src else []} for what, why, src in D.FILLS.get(i, D.BLOOD if p["culture"] == "seanchan" and p["type"] == "city" else []) + ([D.STEDDING["blighted" if p["region"] == "great-blight" else p["status"]]] if p["type"] == "stedding" else [])]
            p["fills"] += [d[i] for d in (D.SIZES, D.OUTSIDE) if i in d]
            self.places.append(p)

    def build_lines(self):
        for i, f in sorted(self.f.items()):
            if f["type"] == "road":
                pts = self.path(D.ROADS[i]) if i in D.ROADS else [r1(self.pos[p]) if isinstance(p, str) else r1(p) for p in f["path"] if not isinstance(p, dict)]
                w = ROAD_WIDTH[f.get("importance", 4)]
                self.lines.append({"id": i, "name": f["name"], "type": "road", "importance": f.get("importance", 4), "confidence": self.confidence(i),
                                   "look": f.get("look") or f.get("character") or "", "stated": bool(f["stated"]), "src": sources(f),
                                   "points": [[*p[:2], 0, w] for p in pts]})
        for n in dict.fromkeys(["andor", "saldaea", "kandor", "arafel", *[i for i in D.REGIONS if self.f[i]["type"] == "nation"]]):
            ring = self.rings[n][0]
            self.lines.append({"id": f"border-{n}", "name": f"Border of {self.f[n]['name']}", "type": "border", "importance": 3, "confidence": "low",
                               "points": [[*p, 0, 0] for p in ring + ring[:1]]})
        b = self.s["blightborder"]["points"]
        self.lines.append({"id": "blightborder", "name": self.f["blightborder"]["name"], "type": "border", "importance": 2, "confidence": "medium", "points": [[*r1(p), 0, 0] for p in b]})

    # ---- checks
    def wrong_way(self):
        """Stated directions between two places, or from a river to a place on or near it, that the drawing contradicts."""
        for i, f in self.f.items():
            for r in f.get("rel") or []:
                to, d = r.get("to"), r.get("dir")
                if i not in self.pos or not isinstance(to, str) or d not in COMPASS or not r.get("stated") or r["how"] not in ("direction", "on", "near"):
                    continue
                u = COMPASS.index(d) * math.pi / 8
                if to in self.river:
                    path = self.river[to]
                    q = min((nearest(self.pos[i], [a[:2], b[:2]]) for a, b in zip(path, path[1:])), key=lambda q: math.dist(q, self.pos[i]))
                    limit = 0
                elif to in self.pos and r["how"] == "direction" and to not in D.LEFT_OUT:
                    q, limit = self.pos[to], math.cos(math.radians(70))
                else:
                    continue
                v = np.asarray(self.pos[i]) - q
                if np.hypot(*v) > .1 and (v[0] * math.sin(u) + v[1] * math.cos(u)) / np.hypot(*v) < limit - .02:
                    yield i, d, to

    def check(self):
        bad = []
        coast = dict(self.land)["westlands"]
        for p in self.places:
            land = self.on_land(p["pos"])
            if not land:
                bad.append(f"{p['id']} is in the sea at {p['pos']}")
        for i in ("river-erinin", "river-manetherendrelle", "river-eldar", "river-dhagon", "river-andahar", "seandar-river", "shon-kifar-river", "kirendad-river"):
            if min(to_path(self.river[i][-1], r, True) for _, r in self.land) > 60 or self.on_land(self.river[i][-1]):
                bad.append(f"{i} stops {min(to_path(self.river[i][-1], r, True) for _, r in self.land):.0f} miles short of the coast")
        for i, path in self.river.items():
            into = D.RIVERS[i][0]
            if into and to_path(path[-1][:2], self.river[into]) > .6:
                bad.append(f"{i} ends {to_path(path[-1][:2], self.river[into]):.1f} miles from {into}")
            if crossings([p[:2] for p in path], coast) > 1:
                bad.append(f"{i} runs through the sea")
            for j, other in self.river.items():
                if i < j and "west-channel" not in i + j and "fingers" not in i + j:
                    n = crosses(path, other)
                    if n > (0 if D.RIVERS[i][0] != j and D.RIVERS[j][0] != i else 1):
                        bad.append(f"{i} crosses {j}")
        for i, f in self.f.items():
            for r in f.get("rel") or []:
                if r["how"] == "on" and r["to"] in self.river and i in self.pos and to_path(self.pos[i], self.river[r["to"]]) > 3:
                    bad.append(f"{i} is {to_path(self.pos[i], self.river[r['to']]):.0f} miles from {r['to']}")
                if r["how"] == "in" and r.get("to") in self.rings and i in self.pos and self.f[r["to"]]["type"] in ("nation", "forest", "swamp") and self.rings[r["to"]]:
                    d = to_path(self.pos[i], self.rings[r["to"]][0], True)
                    if not inside(self.pos[i], self.rings[r["to"]][0]) and d > 12:
                        bad.append(f"{i} is {d:.0f} miles outside {r['to']}")
        for i, x, y in self.wrong_way():
            bad.append(f"{i} is not {x} of {y}")
        for g in self.geometry:
            if g["kind"] == "cliff" and any(min(to_path(q, r, True) for _, r in self.land) > 3 and not self.on_land(q) for q in g["path"]):
                bad.append(f"{g['id']} is in the sea")
        for l in self.lines:
            if l["type"] == "road" and any(crossings([p[:2] for p in l["points"]], ring) for _, ring in self.land):
                bad.append(f"{l['id']} runs through the sea")
        for a, n in self.split.items():
            if n > 1:
                bad.append(f"area {a} is in {n} pieces")
        for i in self.f:
            if self.f[i]["type"] == "river" and i not in D.RIVERS and i not in D.UNKNOWN_RIVERS:
                bad.append(f"{i} is not drawn")
        return bad

    def write(self, out):
        def put(name, doc):
            text = json.dumps(doc, ensure_ascii=False, separators=(",", ":"))
            (out / name).write_text(text.replace('},{"id"', '},\n{"id"') + "\n")
        put("geometry.json", {"format": 1, "features": self.geometry})
        put("spread.json", {i: self.pos[i] for i in sorted(self.guess)})
        put("places.json", self.places)
        put("lines.json", self.lines)
        put("regions.json", self.regions)
        put("meta.json", {"format": 1, "xMin": X0, "xMax": X1, "yMin": POLES[0], "yMax": POLES[1], "equatorY": EQUATOR,
                          "start": {"pos": [8, -60], "altitudeMiles": 30, "headingDeg": 350, "pitchDeg": -25}, "areas": self.areas, "spots": [],
                          "leftOut": D.LEFT_OUT, "unknownCourse": D.UNKNOWN_RIVERS})


def sources(f):
    """Some sources name no book, only the page that was read. The contract wants a string."""
    return [{**s, "book": s.get("book") or "unknown"} for s in f["src"]]


def crosses(a, b):
    n = 0
    for p, q in zip(a, a[1:]):
        for r, s in zip(b, b[1:]):
            def side(o, u, v):
                return (u[0] - o[0]) * (v[1] - o[1]) - (u[1] - o[1]) * (v[0] - o[0])
            n += side(p, q, r) * side(p, q, s) < -1e-6 and side(r, s, p) * side(r, s, q) < -1e-6
    return n


def area(ring):
    a = np.asarray(ring, float)
    b = np.roll(a, -1, 0)
    return float((a[:, 0] * b[:, 1] - b[:, 0] * a[:, 1]).sum() / 2)


def band(path):
    """Outline of a range: its middle line widened to its foothills."""
    a = np.asarray(path, float)
    t = np.gradient(a[:, :2], axis=0)
    n = np.stack([-t[:, 1], t[:, 0]], 1) / np.linalg.norm(t, axis=1)[:, None] * a[:, 3:4]
    return [r1(p) for p in [*(a[:, :2] + n), *(a[:, :2] - n)[::-1]]]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dir", type=pathlib.Path, default=ROOT / "world/skeleton")
    a = ap.parse_args()
    spread = a.dir / "spread.json"
    s = Skeleton(json.loads((a.dir / "merged.json").read_text()), json.loads((a.dir / "places.solved.json").read_text()),
                 json.loads(spread.read_text()) if spread.exists() else None)
    s.write(a.dir)
    bad = s.check()
    print(f"{len(s.places)} places, {len(s.lines)} lines, {len(s.regions)} regions, {len(s.geometry)} shapes, {len(s.areas)} areas")
    print("\n".join(bad) or "No problems found.")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
