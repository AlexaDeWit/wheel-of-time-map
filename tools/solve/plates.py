#!/usr/bin/env python3
"""The plates under the sea, and the small islands that follow from them.

  python3 tools/solve/plates.py [--dir world/skeleton] [--picture out/plates.png]

Writes isles.json: one line for each island. tools/bake/isles.py turns each into a shape. Run it again after a change of
coasts or of globe.json, since the islands keep clear of land and are fitted to the globe. It takes seconds.

What the books say: most islands of the Aryth and the Sea of Storms are homes of the Sea Folk, and many more, small to
middling, lie sprinkled over the ocean and are known to the Sea Folk alone (the 1997 guide). Nobody says where. The Sea
Folk never cross the Aryth, and the few who tried turned back for want of food and water. So the islands here are
our invention, drawn as empty and without names, and none of them makes that crossing easier: see faults().

The story behind them, which is invention too, apart from the mountains, rifts and volcanoes it hangs on: the
Breaking tore the world's crust and left new plates. That was little more than three thousand years ago, and plates move a
few centimetres a year, so nothing has drifted more than a few hundred yards since. Along the new edges everything is raw and
steep: the volcanoes stand where the channelers raised them. Long worn chains of islands, and atolls, take
millions of years. Those are older than the Breaking, and where a new edge ran through one it is snapped in two.
"""
import argparse
import hashlib
import json
import math
import sys
from pathlib import Path

import numpy as np
from scipy.sparse.csgraph import minimum_spanning_tree
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools/bake"))
import curves  # noqa: E402

LAP, X_MIN = 21900.0, -16950.0

# Edges of the plates, in map miles. `kind`: "meet" (one dives under the other, or both crumple), "part" or "slide".
EDGES = {
    "dhoom-line": ("meet", [[-16950, 400], [-15430, 4], [-14770, 800], [-13100, 1080], [-12600, 1000], [-11300, 1060], [-9000, 1150], [-6800, 1150], [-4500, 1060], [-2700, 930], [-1200, 840], [470, 860], [2200, 780], [4090, 735], [4950, 400]],
                   "The Mountains of Dhoom run into the sea at both ends and the guide suspects that they go on beneath it, all round the world, as one upheaval of the Breaking."),
    "sea-folk-trench": ("meet", [[-2700, 930], [-2850, 300], [-3050, -400], [-3050, -1050], [-2720, -1850], [-2000, -2330], [-900, -2480], [300, -2520], [1250, -2650]],
                        "All the isles of the Sea Folk that the books place lie on one long bow some 300 miles off the coast, as islands do behind a trench. The Mountains of Mist stand behind it."),
    "storm-ridge": ("part", [[2000, -1900], [1900, -2300], [1250, -2650], [1420, -2950], [1100, -3500], [900, -3850]],
                    "The Great Rift, where the Waste and Shara come apart, is told to run on into the Sea of Storms."),
    "madmen-trench": ("meet", [[2150, -5700], [2000, -4700], [900, -3850], [-250, -3930], [-1400, -4080], [-2300, -4650], [-2400, -5600], [-2100, -6400], [-900, -6950]],
                      "The guide tells of volcanoes all along the coast of the Land of the Madmen, and of earthquakes in the seas round it."),
    "aryth-ridge": ("part", [[-6800, 1150], [-6950, 300], [-7150, -800], [-7000, -2000], [-6650, -3200], [-6450, -4400], [-6800, -5600], [-6600, -7100]],
                    "Ours. An ocean this wide has an edge in the middle where its floor is made."),
    "seanchan-trench": ("meet", [[-11300, 1060], [-10950, 200], [-11250, -900], [-11400, -1900], [-11150, -2800], [-10500, -3400], [-9900, -4200], [-9850, -5100], [-10400, -6000], [-11600, -6650], [-13200, -6800]],
                        "Ours, from the ranges that stand behind Seanchan's eastern coast."),
    "dividing-channel": ("part", [[-13100, 500], [-13500, -700], [-14000, -2000], [-14400, -3100], [-15900, -4050], [-16950, -4200]], "Seanchan is cut by long straight channels of the sea."),
    "morenal-ridge": ("part", [[4750, 400], [4800, -900], [4750, -2200], [4850, -3400], [4700, -4600], [4800, -6000], [4700, -7100]], "Ours."),
    "south-slide": ("slide", [[2150, -5700], [3200, -5400], [4700, -4600]], "Ours."),
}

# Chains, few and small on purpose: Alexandra asked for the small islands of the Pacific, with great empty water between.
# `path` runs from the young end to the old one where there is one. `n`: how many. `off`: miles either side of it.
# `size`: radius in miles, `feet`: how high a big one stands, `age` 0 to 1 from the start of the path to its end.
# `mix`: shares of the kinds in tools/bake/isles.py. `clear`: miles of sea to the nearest land. `rocks`: islets beside each.
NEW = "Raised in the Breaking along a new edge, so still steep and raw."
OLD = "Older than the Breaking: a hot place in the deep made them one after another while the sea floor slid over it."
CHAINS = {
    "sea-folk-bow-north": dict(edge="sea-folk-trench", path=[[-2230, 520], [-2400, 250], [-2530, -60], [-2640, -400], [-2690, -700]], n=5, off=45, size=(1.1, 2.6), feet=1500, age=(.25, .35), mix=dict(cone=.6, worn=.4), clear=14, rocks=0.3,
                               why="Between the named groups of the Sea Folk, on the same bow."),
    "sea-folk-bow-south": dict(edge="sea-folk-trench", path=[[-2650, -850], [-2640, -1250], [-2430, -1580], [-2150, -1840], [-1700, -2060], [-1150, -2120], [-400, -2200], [300, -2230], [950, -2280]], n=9, off=50, size=(1.1, 3), feet=1700, age=(.25, .4), mix=dict(cone=.55, worn=.45), clear=14, rocks=0.3,
                               why="Between Aile Jafar, Tremalking, Qaim and Cindaking, on the same bow."),
    "storm-ridge": dict(edge="storm-ridge", path=[[1800, -2420], [1230, -2720], [1420, -3120], [1130, -3480], [930, -3760]], n=4, off=28, size=(0.9, 2.4), feet=1300, age=(.1, .1), mix=dict(cone=1), clear=25, rocks=0.42, bare=.5,
                        why="Where the Great Rift's two sides go on parting under the sea. The Southern Sea Folk isles stand on it too."),
    "madmen-bow": dict(edge="madmen-trench", path=[[1680, -5350], [1560, -4700], [820, -4240], [-250, -4200], [-1180, -4320], [-1960, -4700], [-2080, -5500], [-1830, -6180]], n=8, off=35, size=(1.1, 3.2), feet=2900, age=(.05, .15), mix=dict(cone=1), clear=45, rocks=0.24, bare=.45,
                       why="Fire mountains off a coast that the guide says is full of them."),
    "dhoom-west": dict(edge="dhoom-line", path=[[-1480, 900], [-2050, 930], [-2800, 980], [-3900, 1050]], n=5, off=45, size=(1, 3), feet=1300, age=(.5, .7), mix=dict(crags=1), clear=16, rocks=0.54, bare=.5,
                       why="Summits of the Mountains of Dhoom, going under. They grow rarer and stop well short of the other shore."),
    "dhoom-east": dict(edge="dhoom-line", path=[[-12000, 1060], [-11300, 1090], [-10400, 1130]], n=4, off=45, size=(1, 3), feet=1300, age=(.5, .7), mix=dict(crags=1), clear=16, rocks=0.54, bare=.5,
                       why="The same mountains where they leave Seanchan."),
    "dhoom-far-west": dict(edge="dhoom-line", path=[[-16100, 170], [-16500, 330], [-16900, 420]], n=3, off=45, size=(1, 2.5), feet=1100, age=(.5, .7), mix=dict(crags=1), clear=16, rocks=0.54, bare=.4,
                           why="The same mountains going down into the Morenal."),
    "seanchan-bow-north": dict(edge="seanchan-trench", path=[[-11350, 760], [-11250, 250], [-11420, -420]], n=3, off=35, size=(1.1, 2.6), feet=1700, age=(.15, .3), mix=dict(cone=.7, worn=.3), clear=60, rocks=0.24,
                               why="A bow of islands behind a trench, off Seanchan's north-eastern shore."),
    "seanchan-bow-south": dict(edge="seanchan-trench", path=[[-11750, -1900], [-11560, -2600], [-11020, -3080], [-10420, -3700], [-10230, -4500], [-10250, -5200], [-10850, -5980], [-11900, -6430]], n=9, off=40, size=(1.1, 3.4), feet=2300, age=(.1, .3), mix=dict(cone=.7, worn=.3), clear=40, rocks=0.24,
                               why="The same bow further south. Marendalar lies behind it."),
    "aryth-ridge-south": dict(edge="aryth-ridge", path=[[-6520, -4250], [-6470, -4480], [-6600, -4900], [-6760, -5450]], n=4, off=30, size=(1, 4.5), feet=2600, age=(.05, .1), mix=dict(cone=1), clear=300, rocks=0.36, bare=.7,
                              why="Here the ridge in the middle of the ocean was heaped up high enough to stand out of it. Ash and lava."),
    "far-aryth-chain": dict(edge=None, path=[[-4750, -3330], [-4300, -3470], [-3800, -3620], [-3480, -3720], [-3050, -3900], [-2650, -4050]], n=10, off=28, size=(1.1, 4.5), feet=4200, age=(.15, 1), mix=dict(by_age=1), clear=14, rocks=0.18,
                            why=OLD + " The Far Aryth isles of the guide's map are the middle of it."),
    "snapped-chain-west": dict(edge=None, path=[[-1250, -3080], [-700, -3200], [-150, -3330], [480, -3440], [800, -3500]], n=6, off=22, size=(1.1, 3.4), feet=2600, age=(.3, .7), mix=dict(by_age=1), clear=60, rocks=0.18,
                               why=OLD + " The Breaking snapped it at the storm ridge."),
    "snapped-chain-east": dict(edge=None, path=[[1300, -3850], [1750, -3960], [2250, -4080]], n=4, off=22, size=(1.1, 3), feet=500, age=(.75, 1), mix=dict(by_age=1), clear=60, rocks=0.12,
                               why="The older end of the snapped chain, left some 250 miles south of where it would have gone on."),
    "aryth-atolls": dict(edge=None, path=[[-4450, -2250], [-4000, -2420], [-3600, -2560], [-3200, -2680]], n=7, off=60, size=(2.2, 5), feet=12, age=(.8, 1), mix=dict(atoll=1), clear=60, rocks=0,
                         why="Volcanoes that sank long ages before the Breaking. In this warm water the coral kept up with the sea."),
    "west-aryth-chain": dict(edge=None, path=[[-8350, -2700], [-8800, -2950], [-9200, -3170], [-9650, -3350]], n=8, off=28, size=(1.1, 4), feet=3600, age=(.1, 1), mix=dict(by_age=1), clear=60, rocks=0.18,
                             why=OLD + " It lies on Seanchan's side, where no Sea Folk ship goes."),
}
# Ships crossed from Seanchan's east coast to Toman Head and back, and Luthair's from the western ports. Nothing lies within
# this many miles of the straight way, apart from the isles near either shore.
LANES = [([-11900, -700], [-2060, -560]), ([-11900, -700], [-1880, -1050]), ([-12300, -1700], [-2060, -560])]
LANE_CLEAR, LANE_ENDS = 200, 1300
NEAR = 300             # miles from a shore the books do tell of, where one more island makes no crossing easier
LEAST_GAP = 1200       # miles of open water that every way across the Aryth has to cross at one stretch
WIDEST = 14            # miles: bigger ones somebody would surely tell of
MOST = 120             # in all the oceans, islets included: from orbit they still look empty


def rnd(key):
    return np.random.default_rng(int.from_bytes(hashlib.sha256(key.encode()).digest()[:8], "big"))


class Globe:
    """From the map to the globe, as Globe.at() in src/core/globe.ts."""

    def __init__(self, table, meta):
        self.cols, self.rows = table["cols"], table["rows"]
        self.dirs = np.asarray(table["dirs"], float).reshape(self.rows, self.cols, 3)
        self.step, self.pole = LAP / self.cols, meta["equatorY"] + LAP / 4
        self.radius = LAP / 2 / math.pi

    def at(self, x, y):
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
        u, v = (x - X_MIN) / self.step, (self.pole - y) / self.step
        i, j = np.floor(u).astype(int), np.floor(v).astype(int)

        def weights(t):
            return ((1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t ** 2 + 4) / 6, (-3 * t ** 3 + 3 * t ** 2 + 3 * t + 1) / 6, t ** 3 / 6)
        out = 0
        for a, p in zip(range(-1, 3), weights(v - j)):
            for b, q in zip(range(-1, 3), weights(u - i)):
                out = out + (p * q)[..., None] * self.dirs[np.clip(j + a, 0, self.rows - 1), (i + b) % self.cols]
        return out / np.linalg.norm(out, axis=-1, keepdims=True)

    def miles(self, a, b):
        return float(np.arccos(np.clip(self.at(*a) @ self.at(*b), -1, 1)) * self.radius)

    def fit(self, x, y):
        """Turns a step on the map into true miles east and north on the globe there, north being the map's."""
        d = 2.0
        n = self.at(x, y)
        ex, ny = (self.at(x + d, y) - self.at(x - d, y)) * self.radius / (2 * d), (self.at(x, y + d) - self.at(x, y - d)) * self.radius / (2 * d)
        up = ny / np.linalg.norm(ny)
        side = np.cross(up, n)
        return np.array([[ex @ side, ny @ side], [ex @ up, ny @ up]])


def wrap(x):
    return (x - X_MIN) % LAP + X_MIN


def shores(geometry, coasts):
    """Points along every coast but the ice, each with its land, and the rings themselves."""
    rings = []
    for f in geometry:
        if f["kind"] == "land" and "ice-cap" not in f["id"]:
            rings += [(f["id"], np.array(r + r[:1], float)) for r in coasts["rings"].get(f["id"], [f["ring"]])]
    return rings, np.vstack([curves.roughen(r, 0, 4, 0) for _, r in rings])


def along(path, globe):
    """Points every few miles along a chain's line, the true miles run so far, and its heading."""
    p = curves.roughen(curves.smooth_curve(np.asarray(path, float), False, 15), 0, 5, 0)
    dirs = globe.at(p[:, 0], p[:, 1])
    run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(dirs, axis=0), axis=1) * globe.radius)]
    return p, run


def place(geometry, coasts, globe, ice):
    rings, edge = shores(geometry, coasts)
    sea = cKDTree(globe.at(edge[:, 0], edge[:, 1]) * globe.radius)
    isles, taken = [], []                               # taken: direction in miles, radius

    def free(x, y, r, clear, gap):
        d = globe.at(x, y) * globe.radius
        if not ice[0] + 90 < y < ice[1] - 90 or sea.query(d)[0] < clear + r:
            return False
        if any(curves.in_ring(g, np.array([x + k]), np.array([y]))[0] for _, g in rings for k in (-LAP, 0, LAP)):
            return False
        return all(np.linalg.norm(d - p) > 1.35 * (r + q) + gap for p, q in taken)

    def add(chain, c, k, x, y, r, kind, age, feet, turn, rng):
        x = wrap(x)
        atoll = kind == "atoll"
        isles.append({"id": f"{chain}-{k}", "chain": chain, "type": kind, "pos": [round(float(x), 2), round(float(y), 2)], "radius": round(float(r), 2),
                      "topFt": round(float(rng.uniform(7, 14) if atoll else feet)), "age": round(float(age), 2), "long": round(float(rng.uniform(1, 1.5) if kind != "crags" else rng.uniform(1.3, 2.2)), 2),
                      "turn": round(float(turn)) % 180, "bare": c.get("bare", 0) if kind != "atoll" else 0, "fit": [round(float(v), 4) for v in globe.fit(x, y).ravel()]})
        taken.append((globe.at(x, y) * globe.radius, r))

    for chain, c in CHAINS.items():
        rng = rnd("isles " + chain)
        line, run = along(c["path"], globe)
        small, big = c["size"]
        for k in range(1, c["n"] + 1):
            for _ in range(200):
                # Evenly spread but for chance, in knots here and there, as real chains are.
                t = np.clip((k - 0.5 + rng.normal(0, 0.55)) / c["n"], 0, 1)
                j = int(np.searchsorted(run, t * run[-1]).clip(1, len(run) - 1))
                way = line[j] - line[j - 1]
                back = np.linalg.inv(globe.fit(*line[j]))
                x, y = line[j] + back @ rng.normal(0, 0.5 * c["off"], 2).clip(-c["off"], c["off"])
                r = min(big, small * (1 - rng.uniform(0, 0.985)) ** (-1 / 1.5))    # many small ones and few big
                age = c["age"][0] + (c["age"][1] - c["age"][0]) * t
                mix = c["mix"]
                if "by_age" in mix:                     # they wear down and sink, and only warm water has coral to keep up
                    warm = abs(y + 3040) / 60.9 < 27
                    kind = "cone" if age < 0.35 else "worn" if age < 0.72 or not warm else "atoll"
                    r = r if kind != "atoll" else max(r, 1.9)
                else:
                    kind = str(rng.choice(list(mix), p=np.array(list(mix.values())) / sum(mix.values())))
                if free(x, y, r, c["clear"], 3):
                    break
            else:
                continue
            high = 1 if kind == "cone" else 0.75 - 0.3 * age
            feet = max(150, c["feet"] * (r / big) ** 0.9 * high * rng.uniform(0.75, 1.15))
            turn = math.degrees(math.atan2(*(globe.fit(x, y) @ way)[::-1])) + rng.normal(0, 18)
            add(chain, c, k, x, y, r, kind, age, feet, turn, rng)
            # Stacks and islets a few miles off.
            for m in range(int(rng.poisson(1.1 * c["rocks"])) if kind != "atoll" else 0):
                small_r = rng.uniform(0.45, 0.95)
                for _ in range(20):
                    a, d = rng.uniform(0, 2 * math.pi), 1.5 * r + rng.uniform(1.5, 7)
                    u, v = (x, y) + np.linalg.inv(globe.fit(x, y)) @ [d * math.cos(a), d * math.sin(a)]
                    if free(u, v, small_r, c["clear"], 0.4):
                        add(chain, c, f"{k}{'abcdefgh'[m]}", u, v, small_r, "crags" if kind != "cone" else "cone", age, rng.uniform(120, 480), rng.uniform(0, 180), rng)
                        break
    return isles


def crossing(isles, geometry, coasts, globe):
    """The widest stretch of open water that even the easiest way over the Aryth has, hopping from island to island."""
    rings, _ = shores(geometry, coasts)
    pts, side = [], []
    for i, r in rings:
        p = curves.roughen(r, 0, 25, 0)
        p = p[np.unique(np.round(p / 30), axis=0, return_index=True)[1]]
        pts.append(p); side += [1 if r[:, 0].max() < -9000 else 2] * len(p)
    pts += [np.array([i["pos"] for i in isles]).reshape(-1, 2)]; side += [0] * len(isles)
    pts, side = np.vstack(pts), np.array(side)
    west = ~((pts[:, 0] > 900) | (pts[:, 0] < -13500))     # over the Aryth, and not the other way round the world
    pts, side = pts[west], side[west]
    d = globe.at(pts[:, 0], pts[:, 1])
    gap = np.arccos(np.clip(d @ d.T, -1, 1)) * globe.radius
    for s in (1, 2):                                    # each continent and the isles by it count as one
        gap[np.ix_(side == s, side == s)] = 0.001
    gap[gap == 0] = 0.001
    tree = minimum_spanning_tree(gap).tocoo()
    links = sorted(zip(tree.data, tree.row, tree.col))
    group = list(range(len(pts)))

    def find(a):
        while group[a] != a:
            group[a] = group[group[a]]
            a = group[a]
        return a
    a, b = int(np.argmax(side == 1)), int(np.argmax(side == 2))
    for size, i, j in links:
        group[find(i)] = find(j)
        if find(a) == find(b):
            return float(size), pts[i].round().tolist(), pts[j].round().tolist()
    return math.inf, None, None


def faults(isles, geometry, coasts, globe):
    bad = []
    _, edge = shores(geometry, coasts)
    sea = cKDTree(globe.at(edge[:, 0], edge[:, 1]) * globe.radius)
    pos = np.array([i["pos"] for i in isles], float)
    d = globe.at(pos[:, 0], pos[:, 1])
    far = sea.query(d * globe.radius)[0]
    for i, gap in zip(isles, far):
        if gap < i["radius"] + 10:
            bad.append(f"{i['id']} lies {gap:.0f} miles from the coast. Run tools/solve/plates.py")
        if 2 * i["radius"] * i["long"] ** 0.5 > WIDEST:
            bad.append(f"{i['id']} is too big for nobody to have told of it")
        if not np.allclose(i["fit"], globe.fit(*i["pos"]).ravel(), atol=0.03):
            bad.append(f"{i['id']} is not at its true size on this globe. Run tools/solve/plates.py")
    for a, b in LANES:
        p, q = globe.at(*a), globe.at(*b)
        pole = np.cross(p, q) / np.linalg.norm(np.cross(p, q))
        off = np.abs(np.arcsin(np.clip(d @ pole, -1, 1))) * globe.radius
        mid = (p + q) / np.linalg.norm(p + q)
        half = np.arccos(np.clip(p @ q, -1, 1)) / 2 * globe.radius - LANE_ENDS
        for k in np.flatnonzero((off < LANE_CLEAR) & (np.arccos(np.clip(d @ mid, -1, 1)) * globe.radius < half) & (far > NEAR)):
            bad.append(f"{isles[k]['id']} lies {off[k]:.0f} miles from the way the Seanchan sailed")
    if len(isles) > MOST:
        bad.append(f"{len(isles)} islands are too many")
    gap, a, b = crossing(isles, geometry, coasts, globe)
    if gap < LEAST_GAP:
        bad.append(f"one could hop over the Aryth with no stretch longer than {gap:.0f} miles ({a} to {b})")
    return bad, gap


def picture(isles, geometry, coasts, path, k=0.12):
    from PIL import Image, ImageDraw
    k *= 2
    y0, y1 = -7600, 1700
    at = lambda p: ((p[0] - X_MIN) * k, (y1 - p[1]) * k)
    im = Image.new("RGB", (int(LAP * k), int((y1 - y0) * k)), (40, 66, 92))
    draw = ImageDraw.Draw(im)
    for f in geometry:
        if f["kind"] == "land":
            for r in coasts["rings"].get(f["id"], [f["ring"]]):
                draw.polygon([at(p) for p in r], fill=(235, 240, 242) if "ice" in f["id"] else (196, 190, 160))
    for f in geometry:
        if f["kind"] == "range" and f["type"] == "mountains":
            draw.line([at(p) for p in f["path"]], fill=(128, 92, 64), width=9, joint="curve")
    for kind, line, _ in EDGES.values():
        draw.line([at(p) for p in curves.smooth_curve(np.array(line, float), False, 20)], fill={"meet": (226, 96, 70), "part": (250, 200, 90), "slide": (170, 170, 190)}[kind], width=5)
    tint = {"cone": (255, 120, 90), "worn": (130, 230, 130), "atoll": (110, 235, 235), "crags": (245, 245, 245)}
    for i in isles:
        (x, y), r = at(i["pos"]), max(5, i["radius"] * k * 2)
        draw.ellipse([x - r, y - r, x + r, y + r], fill=tint[i["type"]])
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(path)


def read(folder):
    return [json.loads((folder / f"{n}.json").read_text()) for n in ("geometry", "coasts", "globe", "meta")]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dir", type=Path, default=ROOT / "world/skeleton")
    ap.add_argument("--picture")
    a = ap.parse_args()
    geometry, coasts, table, meta = read(a.dir)
    geometry, globe = geometry["features"], Globe(table, meta)
    ice = [next(f["ring"] for f in geometry if f["id"] == f"{w}-ice-cap") for w in ("southern", "northern")]
    isles = place(geometry, coasts, globe, (max(p[1] for p in ice[0]), min(p[1] for p in ice[1])))
    bad, gap = faults(isles, geometry, coasts, globe)
    head = {"format": 1, "about": "Small islands of the open sea, made by tools/solve/plates.py. All of them are our invention: empty, and without names. The 1997 guide says that there are many, and not where.",
            "basis": "guess", "chains": {i: {"edge": c["edge"], "why": c["why"] if c["edge"] is None else f"{c['why']} {NEW}"} for i, c in CHAINS.items()}}
    lines = ",\n".join(json.dumps(i, separators=(",", ":")) for i in isles)
    (a.dir / "isles.json").write_text(json.dumps(head, indent=1)[:-2] + ',\n "isles": [\n' + lines + "\n]}\n")
    if a.picture:
        picture(isles, geometry, coasts, a.picture)
    sizes = np.array([i["radius"] for i in isles]) * 2
    print(f"{len(isles)} islands: {(sizes < 3).sum()} under 3 miles, {(sizes > 10).sum()} over 10, the widest about {sizes.max():.0f}. "
          f"Every way over the Aryth has {gap:.0f} miles of open water at one stretch.")
    print("\n".join(bad) or "No problems found.")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
