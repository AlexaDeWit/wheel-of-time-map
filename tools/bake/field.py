"""The shape of the land as a pure function of position: same point in, same height out, whichever tile asks.

Built in this order: broad land and sea, rolling ground, ranges, peaks, cliffs, level ground for towns,
then everything water and feet have cut into it: passes, lakes, rivers.
"""
from enum import IntEnum

import numpy as np
from scipy.spatial import cKDTree

import curves
import kept
import mouths
import plains
from curves import Rings, Track, natural
from isles import LAGOON, REACH, SLOPES, Isles
from ranges import Range
from noise import LAP, fbm, noise, ridged, smooth, warp, wrap_x


class Biome(IntEnum):  # the order in src/contracts.ts; test_bake.py compares them
    Ocean = 0; Shallows = 1; Lake = 2; Beach = 3; Farmland = 4; Grassland = 5; Forest = 6; Conifer = 7
    Jungle = 8; Swamp = 9; Hills = 10; Rock = 11; Snow = 12; Desert = 13; Steppe = 14; Blight = 15
    BlastedLands = 16; Drowned = 17; City = 18; Ice = 19


B = Biome
MILES_PER_DEGREE = 60.9
# Feet from valley floor to crest in low country, by ground type. `relief` of a `ground` feature wins.
RELIEF = {B.Farmland: 250, B.Grassland: 260, B.Forest: 360, B.Conifer: 440, B.Jungle: 360, B.Swamp: 6, B.Hills: 750,
          B.Rock: 500, B.Snow: 300, B.Desert: 360, B.Steppe: 230, B.Blight: 280, B.BlastedLands: 450, B.Drowned: 3, B.Ice: 250}
TREES = {B.Farmland: .10, B.Grassland: .06, B.Forest: .88, B.Conifer: .8, B.Jungle: .97, B.Swamp: .35, B.Hills: .22,
         B.Steppe: .02, B.Blight: .6, B.Drowned: .25, B.City: .04}
# A lone farm is missing here: its yard is far smaller than a baked step, so relief.ts alone eases its hills.
LIVED_IN = {"city": 2.0, "town": 1.6, "village": 0.8, "fortress": 1.0, "inn": 0.3}
FARMS = {"city": 26.0, "town": 13.0, "village": 6.0, "fortress": 5.0}
NO_FARMS = {B.Desert, B.Blight, B.BlastedLands, B.Swamp, B.Drowned, B.Ice, B.Snow}
# Feet that the sides of a pass have climbed a mile from its floor: a dip in a range, and a corridor with a path of its own.
OPEN, CRAGGY = 260, 1200
SEA_FLOOR = [(-400, -13500), (-160, -11500), (-90, -6000), (-55, -900), (-25, -420), (-6, -130), (0, -6)]
SNOWLINE = [(0, 16500), (30, 15500), (45, 10500), (55, 7500), (62, 5200), (70, 2600), (80, 300), (90, 0)]


def seed_of(name):
    h = 2166136261
    for c in name.encode():
        h = (h ^ c) * 16777619 & 0xFFFFFFFF
    return h % 1_000_003


def blend(a, b, t):
    return a + (b - a) * t


def falling(want, run, share=0.2):
    """The curve that never rises and keeps closest to `want`, with about a `share` of it below the curve."""
    step = max(1.0, run[-1] / 1500)
    at = np.arange(0, run[-1] + step, step)
    blocks = []
    for v in np.interp(at, run, want):
        values, level = [v], v
        while blocks and blocks[-1][1] <= level:
            values = blocks.pop()[0] + values
            level = float(np.quantile(values, share))
        blocks.append((values, level))
    return np.interp(run, at, np.concatenate([np.full(len(v), level) for v, level in blocks]))


def polyline(points, *defaults):
    """[[x, y, a, b]...] with missing extras filled in."""
    return np.array([list(p) + list(defaults[len(p) - 2:]) for p in points], float)


class Field:
    quiet = None

    def __init__(self, features, places=(), equator_y=-3040.0, cities=None, isles=(), roads=(), quiet=()):
        """`features` and `isles` as in docs/WORLD.md. `roads` are their given points, which side ranges stay off."""
        self.equator_y = equator_y
        by = {}
        for f in features:
            by.setdefault(f["kind"], []).append(f)
        self.places = list(places)
        pos = np.array([p["pos"] for p in self.places], float).reshape(-1, 2)
        pos[:, 0] = wrap_x(pos[:, 0])
        around = np.vstack([pos + [k * LAP, 0] for k in (-1, 0, 1)]) if len(pos) else None
        calm = cKDTree(around) if len(pos) else None

        # ---- Coast
        self.calm = calm
        self.land_rings, self.hole_rings, self.all_coasts = [], [], []
        for f in by.get("land", []):
            drawn = [np.array(r + r[:1], float) for r in f["shores"]] if "shores" in f else [natural(f["ring"], True, f.get("rough", 0.28), 11, calm)]
            (self.hole_rings if f.get("hole") else self.land_rings).extend(drawn)
            self.all_coasts += [(f, ring) for ring in drawn]
        # Shores drawn by hand for a city's harbour: the bake adds next to nothing of its own there.
        if len(quiet):
            self.quiet = cKDTree(np.array([[wrap_x(x), y] for x, y in quiet], float))
        self.land = Rings(self.land_rings, 420) if self.land_rings else None
        self.holes = Rings(self.hole_rings, 420) if self.hole_rings else None
        self.shore = self._shore_tree()
        self.bumps = self._keep_places_dry(pos)
        self.isles, self.mouths = Isles([]), {}
        self.mouths = self._open_mouths(by.get("river", []), pos, cities or {})

        # ---- Ground
        self.ground = []
        for f in by.get("ground", []):
            edge = float(f.get("edgeMiles", 10))
            own = [ring for l, ring in self.all_coasts if l["id"] == f["id"]] if f["biome"] == "Ice" else []  # an ice cap is ice to its very shore
            rings = own or [natural(r, True, 0.3, seed_of(f["id"]), None, 4, 1.2 * edge) for r in f.get("rings", [f.get("ring")])]
            self.ground.append((B[f["biome"]], f.get("trees"), edge, Rings(rings, 4 * edge + 5), seed_of(f["id"]), f.get("relief")))
        self.uplands = [(float(f["elevFt"]), float(f.get("edgeMiles", 60)),
                         Rings([smooth_ring(f["ring"])], 2 * float(f.get("edgeMiles", 60)))) for f in by.get("upland", [])]
        courses = [polyline(f["path"], 0.1)[:, :2] for f in by.get("river", [])]
        drawn = [self._drawn_river(f)[:, :2] for f in by.get("river", [])]
        gaps = [f["pos"] for f in by.get("pass", []) if "path" not in f]  # a corridor of its own lies between mountains that stand as high as ever
        homes = [p["pos"] for p in self.places  # stedding are groves of great trees, which need low ground too
                 if p["type"] == "stedding" or p["type"] in LIVED_IN and p.get("status", "inhabited") == "inhabited"]
        homes += [(*np.mean([p[:2] for p in f["ring"]], 0), 18.0, 0.98) for f in by.get("lake", [])]  # lakes fill low ground, not hillsides
        self.ranges = kept.grids(kept.spread(lambda f: Range(
            curves.smooth_curve(polyline(f["path"], 1500 if f.get("type") == "hills" else 9000, 30), False, 15),
            f.get("type") == "hills", seed_of(f["id"]), drawn, gaps, homes, *self._room_for_arms(f, by, drawn, roads)), by.get("range", [])))
        self.plains = []
        self.plains = self._drain_plains(courses)
        self.isles = Isles(isles) if not isinstance(isles, Isles) else isles
        self.cliffs = {}
        self.peaks, self.pads = [], []
        self.peaks = [(*f["pos"], float(f["elevFt"]) - self._foot(f["pos"]), float(f.get("radiusMiles", 8)), bool(f.get("crater")), seed_of(f["id"]))
                      for f in by.get("peak", [])]
        self.cliffs = {}  # two facing cliffs that share an id are the walls of one trench
        for f in by.get("cliff", []):
            path = natural(polyline([p[:2] for p in f["path"]]), False, 0.1, seed_of(f["id"]))
            self.cliffs.setdefault(f["id"], []).append((float(f.get("dropFt") or 600), Track([path], 90)))
        self.sourced = self._sourced(pos)

        # ---- Things that need the height of the ground before them
        self.pads, self.lakes, self.rivers, self.passes = [], [], [], []
        self.river_lines, self.lake_rings = {}, {}
        self._level_towns(pos)
        self._cut_passes(by.get("pass", []))
        self._fill_lakes(by.get("lake", []))
        self._run_rivers(by.get("river", []))
        self.cities = self._place_cities(cities or {})

    # ------------------------------------------------------------ setup
    def _shore_tree(self):
        """Coast without the stretches where two land shapes overlap or a hole's edge lies at sea."""
        lines = []
        box = {id(r): (*r[:, :2].min(0), *r[:, :2].max(0)) for r in self.land_rings}
        for group, other in ((self.land_rings, self.land_rings), (self.hole_rings, [])):
            for r in group:
                hidden = np.zeros(len(r), bool)
                for o in other:
                    if o is not r:
                        (x0, y0, x1, y1), (u0, v0, u1, v1) = box[id(r)], box[id(o)]
                        for dx in (-LAP, 0, LAP):
                            if x1 + dx < u0 or x0 + dx > u1 or y1 < v0 or y0 > v1:
                                continue  # most islands are nowhere near each other
                            hidden |= curves.in_ring(o, r[:, 0] + dx, r[:, 1])
                if group is self.land_rings and self.holes:
                    hidden |= self.holes.inside(wrap_x(r[:, 0]), r[:, 1])
                if group is self.hole_rings and self.land:
                    hidden |= ~self.land.inside(wrap_x(r[:, 0]), r[:, 1])
                runs = np.flatnonzero(np.diff(np.concatenate([[1], hidden, [1]]).astype(int)))
                for a, b in zip(runs[::2], runs[1::2]):
                    if b - a > 1:
                        lines.append(r[a:b])
        return Track(lines, 420) if lines else None

    def _raw_shore(self, x, y):
        far = np.full(len(x), 420.0)
        q = self.shore.query(x, y) if self.shore else None
        if q is not None:
            far[q[0]] = q[1]
        dry = self.land.inside(x, y) if self.land else np.zeros(len(x), bool)
        if self.holes:
            dry &= ~self.holes.inside(x, y)
        return np.where(dry, far, -far)

    def _keep_places_dry(self, pos):
        """Roughening may drown a port, and small islands may have no ring. Each gets a little land of its own."""
        out = []
        self.drowned = []
        if len(pos):
            for p, s, (x, y) in zip(self.places, self._raw_shore(pos[:, 0], pos[:, 1]), pos):
                island = p["type"] == "island"
                if s > (6 if island else 1.5):
                    continue
                if s < -12 and not island:
                    self.drowned.append((p["id"], round(-float(s))))
                out.append((x, y, 11.0 if island else 3.0))
        return out

    def _room_for_arms(self, f, by, courses, roads):
        """How many side ranges `f` sends out to its left and right, and a test for where they may lie."""
        much = f.get("spurs", 0)
        if not np.any(much):
            return (0, 0), None
        keep = [(*p["pos"], 0.0 if p["type"] == "stedding" else 7.0) for p in self.places if p["type"] not in ("pass", "peak")]  # x, y, miles
        keep += [(*g["pos"], 2.0 * g.get("radiusMiles", 8)) for g in by.get("pass", []) + by.get("peak", [])]
        keep += [(*p[:2], r) for p, r in ((g["pos"], g["miles"]) for g in f.get("bare", []))]
        for lines, miles in ((courses, 4.0), ([g["ring"] + g["ring"][:1] for g in by.get("lake", [])], 12.0), (roads, 4.0), ([g["path"] for g in by.get("pass", []) if "path" in g], 12.0),
                             ([c["path"] for c in by.get("cliff", [])], 8.0), ([r["path"] for r in by["range"] if r is not f], 8.0)):
            for line in lines:
                keep += [(*p[:2], miles) for p in curves.roughen([q[:2] for q in line], 0, 8, 0)]
        keep = np.array(keep, float)
        tree = cKDTree(np.column_stack([wrap_x(keep[:, 0]), keep[:, 1]]))

        def clear(x, y, miles):
            x = wrap_x(x)
            if not all((np.hypot(wrap_x(keep[k, 0] - a), keep[k, 1] - b) > m + keep[k, 2]).all()
                       for a, b, m, k in zip(x, y, miles, tree.query_ball_point(np.column_stack([x, y]), miles + keep[:, 2].max())) if k):
                return False
            if self.shore and (self.shore.tree.query(np.column_stack([x, y]))[0] < miles + 6).any():
                return False
            a, b = x[::3], y[::3]  # clear of the edge, so a few points tell which side of it all are on
            return bool((self._raw_shore(a, b) > 0).all()) and not any(curves.in_ring(np.array(g["ring"] + g["ring"][:1], float), a, b).any()
                                                                       for g in by.get("lake", []))
        return np.broadcast_to(much, 2), clear

    def _foot(self, pos):
        """Height of the ground a peak stands on, so that its top ends up at the height asked for."""
        return float(self._ground_height(wrap_x(np.array([float(pos[0])])), np.array([float(pos[1])]), 1.0)[0])

    def _sourced(self, pos):
        """Trees of the places that the books or research pin down equally well, best first."""
        rank = {"high": 0.0, "medium": 0.12, "low": 0.5}
        w = np.array([rank.get(p.get("confidence"), 0.5) + (0 if p.get("stated") else 0.25) for p in self.places])
        return [(float(r), cKDTree(np.vstack([pos[w == r] + [k * LAP, 0] for k in (-1, 0, 1)]))) for r in np.unique(w)]

    def _level_towns(self, pos):
        rows = [(x, y, LIVED_IN[p["type"]]) for p, (x, y) in zip(self.places, pos) if p["type"] in LIVED_IN]
        if rows:
            r = np.array(rows)
            h = self._ground_height(r[:, 0], r[:, 1], 0.25)
            self.pads = [(x, y, rad, float(e)) for (x, y, rad), e in zip(rows, h)]

    def _cut_passes(self, feats):
        """A pass is a notch right through the range it is nearest to."""
        for f in feats:
            if "path" in f:  # a corridor of its own, longer than the range is wide
                line = natural(np.array([[*p, 0.0] for p in f["path"]], float), False, 0.1, seed_of(f["id"]))
                ground = self._ground_height(wrap_x(line[:, 0]), line[:, 1], 4.0)
                mid = int(np.argmin(np.hypot(line[:, 0] - f["pos"][0], line[:, 1] - f["pos"][1])))
                top = float(f.get("elevFt") or 1200.0)
                fall = np.abs(np.arange(len(line)) - mid) / max(mid, len(line) - 1 - mid)
                line[:, 2] = np.minimum(top, blend(top, np.minimum(ground, top), fall))
                self.passes.append((float(f.get("radiusMiles", 4)) / 2, Track([line], 40), CRAGGY))
                continue
            x, y = np.array([wrap_x(f["pos"][0])]), np.array([float(f["pos"][1])])
            best = None
            for r in self.ranges:
                d = np.hypot(wrap_x(r.path[:, 0] - x[0]), r.path[:, 1] - y[0])
                k = int(np.argmin(d))
                if not r.hills and d[k] < 1.5 * r.path[k, 3] and (best is None or d[k] / r.path[k, 3] < best[0]):
                    lo, hi = max(k - 1, 0), min(k + 1, len(r.path) - 1)
                    best = (d[k] / r.path[k, 3], r.path[hi, :2] - r.path[lo, :2], r.path[k, 3])
            if best is None:
                continue
            along = best[1] / np.hypot(*best[1])
            over = np.array([-along[1], along[0]])
            t = np.linspace(-1.2, 1.2, 25)[:, None] * best[2]
            line = np.hstack([[x[0], y[0]] + over * t, np.zeros((25, 1))])
            ground = self._ground_height(wrap_x(line[:, 0]), line[:, 1], 4.0)
            top = float(f.get("elevFt") or max(1200.0, 0.35 * ground.max()))
            fall = np.abs(t[:, 0]) / (1.2 * best[2])
            line[:, 2] = np.minimum(top, blend(top, np.minimum(ground, top), fall))
            line = curves.roughen(line, 0.12, 2, seed_of(f["id"]))
            self.passes.append((float(f.get("radiusMiles", 4)) / 2, Track([line], 40), OPEN))

    def _fill_lakes(self, feats):
        self.exact = set()
        self.still = {f["id"] for f in feats if f.get("elevFt") is None}  # lakes that no river runs through
        for f in feats:
            ring = np.asarray(f["ring"], float) if f.get("exact") else natural(f["ring"], True, 0.15, seed_of(f["id"]), None, 0.5)
            self.exact |= {f["id"]} if f.get("exact") else set()
            r = Rings([ring], 45)
            level = f.get("elevFt")
            if level is None:
                level = float(np.percentile(self._ground_height(wrap_x(ring[:, 0]), ring[:, 1], 1.0), 10)) - 10
            self.lakes.append([f["id"], r, max(4.0, float(level))])
            self.lake_rings[f["id"]] = ring

    def _drawn_river(self, f):
        line = polyline(f["path"], 0.1)
        line[:, 0] = np.unwrap(line[:, 0], period=LAP)
        return natural(line, False, 0.16, seed_of(f["id"]), self.calm)

    def _open_mouths(self, rivers, pos, cities):
        towns = [(x, y, max(cities.get(p["id"], {}).get("radiusFt", 0) / 6000, LIVED_IN[p["type"]])) for p, (x, y) in zip(self.places, pos) if p["type"] in LIVED_IN]
        found = {f["id"]: mouths.find(self._drawn_river(f), lambda p: self.shore_miles(wrap_x(p[:, 0]), p[:, 1], 0.5), towns) for f in rivers if not f.get("into")}
        return {i: m for i, m in found.items() if m}

    def _run_rivers(self, feats):
        lines, left = {}, {f["id"]: f for f in feats}
        for f in feats:
            m = self.mouths.get(f["id"])
            lines[f["id"]] = m.line if m else curves.roughen(self._drawn_river(f), 0, 1.0, 0)
        starts = {}  # an arm of a delta, or a channel round an island, starts on another river
        for i, p in lines.items():
            for j, q in lines.items():
                if i != j:
                    gap = np.hypot(*(q[:, :2] - p[0, :2]).T)
                    if gap.min() < 3 and gap.argmin() > 5:
                        starts[i] = j
        while left:  # a river that joins or leaves another needs the other one's bed first
            ready = [f for f in left.values() if f.get("into") not in left and starts.get(f["id"]) not in left]
            if not ready:
                raise ValueError(f"Rivers flow into each other in a circle: {sorted(left)}")
            for f in ready:
                del left[f["id"]]
                self._run_river(f, lines[f["id"]], self.river_lines.get(starts.get(f["id"])))
        self.rivers = [(i, Track([p[:, [0, 1, 3, 2]]], 60)) for i, p in self.river_lines.items()]
        self._raise_lakes()

    def _place_cities(self, cities):
        """Where the great cities of world/cities.json really stand: id to x, y, miles to the edge, and whether there is
        farmland within the walls. The map moves one off the water and back to its river's bank, so its middle can
        end up miles from the place as recorded. This must follow survey() in src/layers/settlements/site.ts: both
        are tested against stands.json. Only lakes and landmark models, which no great city has, are left out."""
        out = {}
        at = {p["id"]: p["pos"] for p in self.places}
        k = np.arange(40)
        disc = np.sqrt((k + 0.5) / 40)[:, None] * np.column_stack([np.cos(k * 2.4), -np.sin(k * 2.4)])
        for i, c in cities.items():
            if i not in at:
                continue
            r, home = c["radiusFt"] / 6000, np.array(at[i], float)
            near = [np.zeros((0, 5))]  # stretches of river round it: both ends and half the width
            for p in self.river_lines.values():
                q = np.column_stack([wrap_x(p[:, 0] - home[0]), p[:, 1] - home[1], p[:, 2] / 2])
                q = np.column_stack([q[:-1, :2], q[1:, :2], q[1:, 2]])
                near.append(q[(np.hypot(q[:, 0], q[:, 1]) < 5 * r + 3) & (np.abs(q[:, 2] - q[:, 0]) < LAP / 2)])
            near = np.vstack(near)

            def off(p, rivers):  # from the nearest point of each stretch to each of p
                way = rivers[:, 2:4] - rivers[:, :2]
                to = p[:, None] - rivers[:, :2]
                t = np.clip((to * way).sum(2) / np.maximum((way ** 2).sum(1), 1e-12), 0, 1)
                return to - t[..., None] * way

            def wet(mid):
                p = mid + disc * r
                water = self.shore_miles(wrap_x(home[0] + p[:, 0]), home[1] + p[:, 1], 0.1) <= 0
                return int((water | (np.hypot(*np.moveaxis(off(p, near), 2, 0)) < near[:, 4] + 35 / 6000).any(1)).sum()) / 40
            mid = np.zeros(2)
            best = wet(mid)
            if best > 0.3:
                for d in (0.5, 1, 1.5, 2.2, 4):
                    for a in np.arange(16) / 16 * 2 * np.pi:
                        to = d * r * np.array([np.cos(a), -np.sin(a)])
                        share = wet(to)
                        if share < best - 0.05:
                            best, mid = share, to
                    if best < 0.25:
                        break
            wide = near[near[:, 4] >= 75 / 6000]  # streams may run through
            for _ in range(4 if c["radiusFt"] > 2500 and len(wide) else 0):
                back = off(mid[None], wide)[0]
                far = np.hypot(*back.T)
                j = int(far.argmin())
                over = r * 0.9 + wide[j, 4] - far[j]
                if over < 100 / 6000:
                    break
                mid = mid + back[j] / (far[j] or 1) * over
            out[i] = (float(wrap_x(home[0] + mid[0])), float(home[1] + mid[1]), r, bool(c.get("open")))
        return out

    def _raise_lakes(self):
        """A lake that no river runs through rises with the country round it, but stays well below the slopes that lead down
        to the rivers and other lakes near it, at half their height, so that there is land between."""
        rings = {i: (wrap_x(r[:, 0]), r[:, 1]) for i, r in self.lake_rings.items()}
        want = {}
        for i, _, level in self.lakes:
            want[i] = level
            if i in self.still:
                x, y = rings[i]
                h, bulk, broad = self._ground_parts(x, y, 1.0)
                near = [q for _, track in self.rivers if (q := track.query(x, y)) is not None]
                level = float(np.percentile(h + self._lift(near, broad, bulk, self.shore_miles(x, y, 1.0)), 10)) - 10
                for _, d, cols, *_ in near:
                    level = min(level, float((cols[:, 0] + 11 * np.maximum(d - cols[:, 1] * 0.6, 0) ** 1.25).min()))
                want[i] = level
        done = []
        for lake in sorted(self.lakes, key=lambda lake: (want[lake[0]], lake[0])):  # from the lowest up
            x, y = rings[lake[0]]
            level = want[lake[0]]
            for _, shape, lower in done:
                gap = float(-shape.signed(x, y).max())
                if gap < shape.reach:
                    level = min(level, lower + 12 * max(gap, 0) ** 1.15)
            if lake[0] in self.still:
                lake[2] = max(level, 4.0)
            done.append(lake)

    def _run_river(self, f, line, origin):
        parent = self.river_lines.get(f.get("into"))
        end = None
        if parent is not None:  # stop exactly on the parent
            gap = np.hypot(wrap_x(parent[:, 0] - line[-1, 0]), parent[:, 1] - line[-1, 1])
            k = int(np.argmin(gap))
            if gap[k] > 0.01:
                target = [line[-1, 0] + wrap_x(parent[k, 0] - line[-1, 0]), parent[k, 1], line[-1, 2]]
                line = curves.roughen(np.vstack([line, target]), 0.1, 1.0, 5)
            end = parent[k, 3]
        x, y = wrap_x(line[:, 0]), line[:, 1]
        top = None
        if origin is not None:
            k = int(np.argmin(np.hypot(*(origin[:, :2] - line[0, :2]).T)))
            line[0, :2], top = origin[k, :2], origin[k, 3]
            x, y = wrap_x(line[:, 0]), line[:, 1]
        ground = self._ground_height(x, y, 0.5)
        for width, track, steep in self.passes:
            ground = np.minimum(ground, self._notch(x, y, 0.5, ground, width, track, steep))
        run = np.concatenate([[0], np.cumsum(curves.seg_len(line))])
        ground = np.minimum(ground, self._lowest_beside(line, x, y))
        lakes = []
        for lake in self.lakes:
            inside = lake[1].inside(x, y)
            if inside.any():
                lakes.append((lake, inside))
                ground = np.where(inside, np.minimum(ground, lake[2]), ground)
                if inside[-1] and end is None:
                    end = lake[2]
        if end is None:
            end = 0.0
        if top is not None:
            ground = np.minimum(ground, top + 15)
        # Falls all the way, along the low side of the ground it crosses. It cuts through the rises, and sample()
        # lifts the few dips to its banks, so that no long stretch lies flat at the level of one hollow upstream.
        fall = min(0.5, 0.4 * max(float(np.percentile(ground[:max(1, len(ground) // 20)], 20)) - 15 - end, 0) / run[-1])
        bed = np.maximum(falling(ground - 15 + fall * run, run) - fall * run, end)
        # Spread steps in the bed out over about 40 miles. Averaging a falling line leaves it falling.
        n = int(min(41, 2 * (len(bed) // 4) + 1))
        pad = np.concatenate([np.full(n // 2, bed[0]), bed, np.full(n // 2, bed[-1])])
        bed = np.minimum(np.convolve(pad, np.ones(n) / n, "valid"), bed)
        mouth = self.mouths.get(f["id"])
        left = np.maximum((mouth.level if mouth else run[-1]) - run, 0)  # at a mouth the tide comes up the river
        bed = np.maximum(bed, end + 0.12 * left)  # never quite flat
        bed = np.minimum(bed, end + 3 * left + 0.04 * left ** 2)  # down to exactly the water it joins
        if top is not None:
            bed = np.minimum(bed, top - (top - end) * run / run[-1] * 0.5)
            bed[0] = top
        bed = np.minimum.accumulate(bed)
        for lake, inside in lakes:  # a lake sits at the level at which the river leaves it
            self.still.discard(lake[0])
            level = float(bed[inside].min())
            if not inside[-1] or lake[2] > level:
                lake[2] = min(lake[2], max(level, 4.0))
            bed = np.where(inside, np.maximum(bed.min(where=inside, initial=1e9), 0), bed)
        bed = np.minimum.accumulate(bed)
        self.river_lines[f["id"]] = np.column_stack([line[:, 0], line[:, 1], line[:, 2], bed])

    def _lowest_beside(self, line, x, y):
        """The lowest dry land within 30 miles to either side, so that a river runs at the bottom of its country."""
        k = np.arange(0, len(x), max(1, len(x) // 400))
        ahead = np.column_stack([line[np.minimum(k + 12, len(x) - 1), i] - line[np.maximum(k - 12, 0), i] for i in (0, 1)])
        ahead = ahead / np.maximum(np.hypot(*ahead.T), 1e-6)[:, None]
        low = np.full(len(k), np.inf)
        for off in (-30, -22, -15, -9, -5, 5, 9, 15, 22, 30):
            px, py = wrap_x(x[k] - ahead[:, 1] * off), y[k] + ahead[:, 0] * off
            h, bulk, _ = self._ground_parts(px, py, 4.0)
            low = np.minimum(low, np.where((h > 0) & (bulk < 300), h + 2 * abs(off), np.inf))  # land may fall a little towards the river
        return np.interp(np.arange(len(x)), k, np.where(np.isfinite(low), low, 1e9))

    # ------------------------------------------------------------ evaluation, x already wrapped
    def _wild(self, x, y):
        """How freely the shore wanders here: 1 nearly everywhere, and close to 0 along a harbour drawn by hand."""
        if self.quiet is None:
            return 1.0
        d = np.minimum(self.quiet.query(np.column_stack([x, y]), distance_upper_bound=3)[0], 3)
        return 0.03 + 0.97 * smooth((d - 0.6) / 2.4)

    def shore_miles(self, x, y, step):
        s = self._raw_shore(x, y)
        for bx, by, r in self.bumps:
            d = np.hypot(wrap_x(x - bx), y - by)
            near = d < 4 * r
            if near.any():
                lump = r * (1 + 0.5 * noise(x[near], y[near], r * 1.5, 77)) - d[near]
                s[near] = np.maximum(s[near], lump)
        near = np.abs(s) < 6
        if near.any():
            s[near] += 0.7 * fbm(x[near], y[near], 3.7, step, 21) * smooth(2 - np.abs(s[near]) / 3) * self._wild(x[near], y[near])
        s = mouths.wash(self.mouths.values(), x, y, step, s, self._wild)
        isle = self.isles.shore(x, y, step)
        return np.where(isle > -REACH, np.maximum(s, isle), s)

    def ground_weights(self, x, y, step):
        """How strongly each mapped ground type holds at each point, edges ragged."""
        out = []
        for biome, trees, edge, rings, seed, relief in self.ground:
            x0, y0, x1, y1 = rings.box
            idx = np.flatnonzero((x > x0) & (x < x1) & (y > y0) & (y < y1))
            if len(idx):
                d = rings.signed(x[idx], y[idx]) + (0.8 if biome in (B.Blight, B.BlastedLands, B.Ice) else 1.7) * edge * fbm(x[idx], y[idx], max(4, 3 * edge), step, seed)
                if biome is B.Ice:
                    d = d + 2.5 * edge  # pack ice reaches out past the shore
                out.append((biome, trees, idx, smooth(d / edge / 1.2 + 0.5), relief))
        return out

    def _mountains(self, x, y, step):
        """Feet to add for ranges, and the smooth bulk of them, which decides how steep valleys may be."""
        add, bulk = np.zeros(len(x), np.float32), np.zeros(len(x), np.float32)
        for r in self.ranges:
            got = r.read(x, y, step)
            if got is not None:
                idx, h, mass = got
                # Where two ranges meet, the higher wins but both still show.
                add[idx] = (add[idx] ** 3 + h ** 3) ** (1 / 3)
                bulk[idx] = np.maximum(bulk[idx], mass)
        return add, bulk

    def _relief(self, x, y, step, weights):
        """Feet from valley floor to crest: as the country gives it, or by ground type and then uneven from one country to the next.
        And how far it is given, 0 to 1."""
        relief, free = np.full(len(x), 280.0), np.ones(len(x))
        for biome, _, idx, w, told in weights:
            if told is not None or biome in RELIEF:
                relief[idx] = blend(relief[idx], RELIEF[biome] if told is None else told, w)
                free[idx] = blend(free[idx], 1.0 if told is None else 0.0, w)
        return relief * np.exp((0.2 + 0.5 * free) * fbm(x, y, 210, step, 45, floor=60)), 1 - free

    def _drain_plains(self, courses):
        def relief(x, y, step):
            s = self.shore_miles(x, y, step)
            out, known = self._relief(x, y, step, self.ground_weights(x, y, step))
            out = np.minimum(out, 800)
            for r in self.ranges:  # foothills ease into the plain, but not where a country gives its own relief
                half = r.path[:, 3].max()
                q = Track([r.path], 4 * half, laps=False).query(x, y)
                if q is not None:
                    out[q[0]] = np.maximum(out[q[0]], min(600, 180 + 0.05 * r.path[:, 2].max()) * smooth((3.6 * half - q[1]) / (2.4 * half)) * (1 - known[q[0]]))
            return np.where(s > 0, np.maximum(out * smooth(s / 30 + 0.15), 1), 0)
        return plains.build_all([plains.Plain(b, relief, courses, 4001 + 17 * k) for k, b in enumerate(plains.boxes(self.land_rings))])

    def _ground_height(self, x, y, step, weights=None, shore=None):
        """Dry land before anything is cut into it, and the sea bed."""
        return self._ground_parts(x, y, step, weights, shore)[0]

    def _ground_parts(self, x, y, step, weights=None, shore=None):
        s = self.shore_miles(x, y, step) if shore is None else shore
        weights = self.ground_weights(x, y, step) if weights is None else weights
        land = s > 0
        inland = 1 - np.exp(-np.maximum(s, 0) / 260)
        h = 12 + 70 * (1 - np.exp(-np.maximum(s, 0) / 14)) + 1150 * inland * (0.8 + 0.7 * fbm(x, y, 700, step, 31, floor=90))
        for elev, edge, rings in self.uplands:
            h = blend(h, elev, smooth(rings.signed(x, y) / edge + 0.5))
        relief = self._relief(x, y, step, weights)[0]
        low = np.ones(len(x))
        for biome, _, idx, w, _ in weights:
            if biome in (B.Swamp, B.Drowned):
                low[idx] = np.minimum(low[idx], 1 - (0.75 if biome is B.Swamp else 0.97) * w)
        h = h * low
        broad = h
        roll = fbm(x, y, 55, step, 41, gain=0.95)
        # Hill country breaks into ridges, plains only swell.
        broken = ridged(*warp(x, y, 14, 3, step, 47), 11, step, 43) - 0.45
        swell, drained = np.full(len(x), 0.6), np.zeros(len(x))
        for p in self.plains:
            got = p.read(x, y, step)
            if got is not None:
                swell[got[0]] = blend(swell[got[0]], 0.12, got[2])
                drained[got[0]] += got[1]
        h = h + relief * (swell * roll + broken * smooth((relief - 450) / 500)) * smooth(s / 9 + 0.1)
        mount, bulk = self._mountains(x, y, step)
        h = h + drained * smooth(s / 9 + 0.1) * (1 - 0.8 * smooth(bulk / 2500))
        h = h + mount * smooth(s / 9 + 0.12)
        for px, py, top, radius, crater, seed in self.peaks:
            dx, dy = wrap_x(x - px), y - py
            d = np.hypot(dx, dy)
            near = d < 1.25 * radius
            if near.any():
                dn, a = d[near], np.arctan2(dy[near], dx[near])
                rn = dn / radius
                # Gullies run straight down the flanks and wander a little.
                gully = 0.0
                for k, (n, amp) in enumerate(((7, .5), (15, .32), (31, .18))):
                    if radius * 2 * np.pi / n > 2 * step:
                        gully = gully + amp * np.cos(a * n + seed + 2.2 * noise(x[near], y[near], radius * 0.6, seed + k))
                cone = np.clip(1 - rn * (1 + 0.05 * gully + 0.25 * noise(x[near], y[near], radius, seed + 8)), 0, 1)
                shape = 0.62 * cone ** 2.6 + 0.38 * cone ** 1.25
                rough = 1 + (0.09 * gully + 0.16 * fbm(x[near], y[near], radius * 0.45, step, seed + 9)) * smooth(rn * 4) * smooth((1 - rn) * 3)
                if crater:
                    shape = shape - 0.10 * np.exp(-(dn / (0.055 * radius)) ** 2) * (1 if step < 0.1 * radius else 0)
                base = h[near]
                h[near] = np.maximum(h[near], base + top * shape * rough)
                bulk[near] = np.maximum(bulk[near], top * cone)
        bulk = bulk.astype(float)  # whether or not there is a cliff, or a tile would round otherwise without one
        for walls in self.cliffs.values():
            up, down = np.zeros(len(x)), np.zeros(len(x))
            for drop, track in walls:
                q = track.query(x, y)
                if q is None:
                    continue
                idx, d, _, run, side, total = q
                ends = smooth(np.minimum(run, total - run) / np.maximum(0.12 * total, 1))
                face = smooth(d / max(0.35, step * 0.5))
                share = 0.45 if len(walls) > 1 else 1.0
                up[idx] = np.maximum(up[idx], np.where(side > 0, share * drop * ends * face * np.exp(-(d / 42) ** 2), 0))
                if len(walls) > 1:
                    down[idx] = np.maximum(down[idx], np.where(side > 0, 0, (1 - share) * drop * ends * face * smooth((74 - d) / 25)))
            up = np.where(down > 0, 0, up)
            h = h + (up - down) * (1 + 0.35 * fbm(x, y, 12, step, 51)) if (up.any() or down.any()) else h
            h = np.where(down > 0, np.maximum(h, 60 + 0.12 * np.maximum(h + down, 0)), h)
            bulk = np.maximum(bulk, up)
        own, lagoon, _ = self.isles.feet(x, y, step)
        here = land & (own > 0)
        h[here] = own[here]
        bulk[here] = np.maximum(bulk[here], own[here])
        h = np.maximum(h, np.minimum(4 + 3 * np.minimum(np.maximum(s, 0), 8), np.where(here, own + 4, np.inf)))
        for px, py, r, level in self.pads:
            d = np.hypot(wrap_x(x - px), y - py)
            near = d < 2.6 * r
            if near.any():
                h[near] = blend(h[near], level, 0.92 * smooth((2.6 * r - d[near]) / (1.6 * r)))
        if not land.all():
            sea = ~land
            rough = fbm(x[sea], y[sea], 180, step, 61, floor=40)
            # The shelf is wide in some places and narrow in others.
            off, out = s[sea], self.isles.shore(x[sea], y[sea], step)
            near = out > -REACH
            if near.any():  # the shelf belongs to the continent, however near an island lies
                off[near] = np.minimum(self._raw_shore(x[sea][near], y[sea][near]), 0)
            depth = np.interp(off * np.exp(1.1 * rough + 0.5 * fbm(x[sea], y[sea], 60, step, 62, floor=8)), *zip(*SEA_FLOOR))
            depth = depth * (1 + 0.3 * rough) + 0.12 * np.abs(depth) * fbm(x[sea], y[sea], 60, step, 63, floor=12)
            depth[near] = np.maximum(depth[near], np.interp(out[near], *zip(*SLOPES)))
            depth[lagoon[sea]] = np.maximum(depth[lagoon[sea]], LAGOON)
            h[sea] = np.clip(depth, -19000, -3)
        return h, bulk, broad

    def _notch(self, x, y, step, h, width, track, steep):
        q = track.query(x, y)
        if q is None:
            return h
        idx, d, cols, *_ = q
        d = d * (1 + 0.55 * fbm(x[idx], y[idx], 9, step, 57)) + 0.8 * fbm(x[idx], y[idx], 2.5, step, 58)
        wall = steep * np.maximum(d - width, 0) ** 1.2
        h = h.copy()
        h[idx] = np.minimum(h[idx], cols[:, 0] + wall)
        return h

    def _lift(self, rivers, broad, bulk, s):
        """Whole country that would lie lower than its river is raised, with its hills, and sinks back far from it."""
        lift = np.zeros(len(broad))
        for idx, d, cols, *_ in rivers:
            lift[idx] = np.maximum(lift[idx], np.maximum(cols[:, 0] + 20 - broad[idx], 0) * smooth((60 - d) / 30))
        return lift * smooth(s / 9) * (1 - smooth(bulk / 1500))

    def sample(self, x, y, step):
        """Height in feet, biome, tree cover 0..1, miles from the shore, guess 0..1."""
        x, y = wrap_x(np.asarray(x, float)), np.asarray(y, float)
        s = self.shore_miles(x, y, step)
        weights = self.ground_weights(x, y, step)
        h, bulk, broad = self._ground_parts(x, y, step, weights, s)
        land = s > 0
        for width, track, steep in self.passes:
            h = np.where(land, self._notch(x, y, step, h, width, track, steep), h)
        rivers = [q for _, track in self.rivers if (q := track.query(x, y)) is not None]
        h = h + self._lift(rivers, broad, bulk, s)  # before the lakes, so that their shores still come down to the water
        lake = np.zeros(len(x), bool)
        near = []
        for _, rings, level in self.lakes:
            x0, y0, x1, y1 = rings.box
            idx = np.flatnonzero((x > x0) & (x < x1) & (y > y0) & (y < y1) & land)
            if len(idx):
                d = rings.signed(x[idx], y[idx])
                near.append((idx, d, level, smooth((25 + d) / 15)))  # land farther off keeps its own shape
                lake[idx[d > 0]] = True
        # Every shore is raised before any is cut down, so the order of the lakes is nothing. A high lake doesn't raise the
        # slopes that lead down to a lower one, by the same slope that _raise_lakes() leaves between them.
        most = np.full(len(x), np.inf)
        for idx, d, level, _ in near:
            most[idx] = np.minimum(most[idx], level + 5 * smooth(-d) + 12 * np.maximum(-d, 0) ** 1.15)
        for idx, d, level, share in near:
            h[idx] = blend(h[idx], np.maximum(h[idx], np.minimum(level + 5 * smooth(-d), most[idx])), share)
        for idx, d, level, share in near:
            bank = level + 8 + (25 + bulk[idx] / 14) * np.maximum(-d, 0) ** 1.15
            h[idx] = blend(h[idx], np.minimum(h[idx], bank), share)
        for idx, d, level, _ in near:
            h[idx] = np.where(d > 0, level, h[idx])
        carved = np.zeros(len(x), bool)
        near = rivers
        for idx, d, cols, *_ in near:  # land drains to the river, so none beside it lies lower than its banks
            off = np.maximum(d - cols[:, 1] * 0.6, 0)
            bank = cols[:, 0] + 6 + 2 * off
            dry = land[idx] & ~lake[idx] & (h[idx] < bank)
            h[idx] = np.where(dry, blend(h[idx], bank, smooth((32 - off) / 22)), h[idx])
        for q in near:
            idx, d, cols, *_ = q
            bed, width = cols[:, 0], cols[:, 1]
            # At least a sample and a half of level floor, so a coarse mesh can't bury the river.
            floor = np.maximum(width * 0.6, 0.8 * step)
            off = np.maximum(d - floor, 0)
            side = (22 + bulk[idx] / 11) * off ** 1.25
            cut = np.minimum(h[idx], bed + 6 + side)
            bank = smooth(off / max(0.25, 0.75 * step))
            # Ground too coarse for the channel is its bank, which the river is drawn on. The map cuts the channel close up.
            deep = 8 if step > 1.5 else 1.5  # tiles down to z4 are told in steps of 8 ft; the map digs the bed itself
            cut = blend(np.where(width * 0.6 < 0.8 * step, bed + 5, bed - deep), cut, bank)
            cut = np.where(carved[idx], np.minimum(cut, h[idx]), cut)  # a side river never dams the main one
            carved[idx] |= bank < 1
            dry = land[idx] & ~lake[idx]
            h[idx] = np.where(dry, np.maximum(cut, 1), h[idx])
        biome, trees = self._cover(x, y, step, h, bulk, s, lake, weights)
        return h, biome, trees, s, self._guess(x, y) * smooth(1 + s / 60)  # open sea is nobody's guess

    # ------------------------------------------------------------ what grows there
    def _cover(self, x, y, step, h, bulk, s, lake, weights):
        lat = np.abs(y - self.equator_y) / MILES_PER_DEGREE + 2.5 * fbm(x, y, 240, step, 71)
        damp = fbm(x, y, 330, step, 73) + 0.35 * np.exp(-np.maximum(s, 0) / 120) + 0.15
        # From high up, woods and fields smaller than a few samples would be lone dots. Leave them out.
        small = max(0.02, 5 * step)
        patch = fbm(x, y, 34, step, 79, floor=small)
        biome = np.full(len(x), int(B.Grassland))
        biome[patch > 0.42 - 0.35 * np.clip(damp, 0, 0.6)] = B.Forest
        biome[(damp < -0.2)] = B.Steppe
        biome[(lat < 33) & (lat > 15) & (damp < -0.2)] = B.Desert
        hot = lat < 14
        biome[hot & (damp > -0.05)] = B.Jungle
        cold = (lat > 56) & (biome == B.Forest)
        biome[cold] = B.Conifer
        biome[lat > 67] = B.Steppe
        biome[lat > 71] = B.Snow
        cover = np.zeros(len(x))
        known = np.full(len(x), np.nan)
        firm = np.zeros(len(x), bool)
        pock = self._pock(x, y, step) if any(b is B.Blight for b, *_ in weights) else None
        for b, trees, idx, w, _ in weights:
            # Sound ground keeps or loses a little to the Blight either way.
            line = 0.5 if pock is None else 0.5 + np.clip(np.where(b is B.Blight, -1, biome[idx] == B.Blight) * pock[idx], -0.44, 0.44)
            on = idx[w > line]
            biome[on] = b
            known[on] = np.nan if trees is None else trees
            firm[on] = True
        for b, trees, edge, rings, *_ in self.ground if pock is not None else ():
            if b is B.Blight:  # spots of it lie well before the rest, ever fewer and smaller
                k = np.flatnonzero(pock > 0.15)
                d = -rings.signed(x[k], y[k])
                on = k[(d < 2 * edge) & (pock[k] > 0.15 + 0.3 * np.maximum(d, 0) / edge) & firm[k] & (biome[k] != B.BlastedLands)]
                biome[on] = b
                known[on] = trees
        # No country is all one thing: thin forests have clearings, open country has thickets, unless it is given next to no trees.
        share = np.where(np.isnan(known), 0.5, known)
        woods, open_land = np.isin(biome, [B.Forest, B.Conifer]) & firm, np.isin(biome, [B.Grassland, B.Farmland]) & firm
        biome[woods & (patch < 0.75 - 1.35 * share - 0.25)] = B.Grassland
        thicket = open_land & (share > 0.03) & (patch > 0.52 - 0.7 * np.minimum(share, 0.5))
        biome[(biome == B.Farmland) & (fbm(x, y, 26, step, 81, floor=small) > 0.12)] = B.Grassland
        biome[thicket] = np.where(lat[thicket] > 57, int(B.Conifer), int(B.Forest))
        known[thicket] = 0.75
        known[woods & (biome == B.Grassland)] = 0.12
        rough_hills = (bulk > 900) & np.isin(biome, [B.Grassland, B.Steppe, B.Farmland])
        # Slopes are wooded, with bare hillsides between. Blight, desert and the like climb them unchanged.
        biome[rough_hills] = np.where(patch[rough_hills] + 0.5 * damp[rough_hills] > -0.02,
                                      np.where(lat[rough_hills] > 50, int(B.Conifer), int(B.Forest)), int(B.Hills))
        known[rough_hills] = np.nan
        for p in self.places:
            r = FARMS.get(p["type"])
            if not r or r < 1.5 * step or p.get("status", "inhabited") != "inhabited" or p.get("culture") in ("aiel", "ogier"):
                continue
            d = np.hypot(wrap_x(x - p["pos"][0]), y - p["pos"][1])
            near = d < 1.6 * r
            if near.any():
                j = np.flatnonzero(near)
                ok = d[j] < r * (1 + 0.55 * fbm(x[j], y[j], max(3, r * 0.7), step, 83))
                ok &= ~np.isin(biome[j], list(NO_FARMS)) & (bulk[j] < 900)
                biome[j[ok]] = B.Farmland
                known[j[ok]] = np.nan
        for b, trees, edge, rings, *_ in self.ground:
            if b == B.Forest and edge <= 1:  # a wood this small is drawn for one place, so the fields of the next village leave it standing
                inside = rings.signed(x, y) > 0
                biome[inside], known[inside] = b, trees
        own, _, bare = self.isles.feet(x, y, step)
        mine = own > 0
        if mine.any():  # wind and salt keep the cold ones bare of trees, and fresh lava grows nothing yet
            near = lat[mine]
            biome[mine] = np.select([near < 28, near < 50, near < 64], [int(B.Jungle), np.where(patch[mine] + 0.3 > 0, int(B.Forest), int(B.Grassland)), int(B.Grassland)], int(B.Steppe))
            known[mine] = np.where(near < 50, np.where(own[mine] < 20, 0.55, np.nan), 0)
            lava = mine & (fbm(x, y, 2.5, step, 89) + 1.1 * np.nan_to_num(bare) > 0.55)
            biome[lava], known[lava] = B.Rock, np.nan
        line = np.interp(lat, *zip(*SNOWLINE)) * (1 + 0.16 * fbm(x, y, 21, step, 85))
        keep = np.isin(biome, [B.BlastedLands, B.Ice])
        high = ~keep & (h > 0.62 * line) & (bulk > 1200)
        # Below the tree line, crests and crags that stand out over the slopes round them are bare too, so that side
        # ranges show from far away as they do from near. `bulk` is half again the height of those slopes.
        high |= ~keep & (h > 0.32 * line) & (bulk > 1500) & (h > 600 + 0.75 * bulk) & (biome != B.Desert)
        biome[high] = B.Rock
        known[high] = np.nan
        white = ~keep & (h > line) & (biome != B.Desert)
        biome[white] = B.Snow
        known[white] = np.nan
        for b, t in TREES.items():
            cover[biome == b] = t
        cover = np.where(np.isnan(known), cover, known)
        clump = 1 + 0.45 * fbm(x, y, 9, step, 87) + 0.25 * patch
        cover = np.clip(cover * clump, 0, 1) * np.clip((0.75 * line - h) / (0.14 * line + 1), 0, 1)
        for p in self.places:
            r = {"city": 1.3, "town": 0.6}.get(p["type"])
            if r and step <= 4 and p.get("status", "inhabited") == "inhabited":
                px, py, size, fields = self.cities.get(p["id"], (*p["pos"], None, False))
                if size:  # the houses thin out at the edge, and some cities have farmland within the walls
                    r = 1.2 if fields else 0.92 * size
                d = np.hypot(wrap_x(x - px), y - py)
                biome[d < max(r, 0.71 * step)] = B.City
        shore = (s > 0) & (s < np.where(mine, min(0.16, step), min(0.5, step))) & ~np.isin(biome, [B.City, B.Ice, B.Snow, B.Drowned, B.Swamp]) & (bulk < 1500)
        biome[shore] = B.Beach
        sea = s <= 0
        ice = sea & (biome == B.Ice)
        biome[sea] = np.where(h[sea] > -330, int(B.Shallows), int(B.Ocean))
        biome[ice] = B.Ice
        biome[lake] = B.Lake
        cover[np.isin(biome, [B.Ocean, B.Shallows, B.Lake, B.Ice, B.Beach, B.Rock, B.Snow])] = 0
        return biome.astype(np.uint8), cover

    def _pock(self, x, y, step):
        """The Blight has no line where it begins: a spot here, a sickly cast there (TGS 22). High where its
        sickness takes hold, low where sound ground holds out, and nothing either way close to where people live.
        No sound ground is left round the fallen places of Malkier (EotW 48)."""
        out = 1.5 * fbm(x, y, 18, step, 89) + 0.6 * fbm(x, y, 60, step, 91)
        for p in self.places:
            if p.get("status", "inhabited") == "inhabited" and FARMS.get(p["type"]):
                out *= smooth((np.hypot(wrap_x(x - p["pos"][0]), y - p["pos"][1]) - 3) / 6)
            elif p.get("culture") == "malkieri":
                near = smooth((24 - np.hypot(wrap_x(x - p["pos"][0]), y - p["pos"][1])) / 8)
                out = np.maximum(out, 0.44 * near - 2 * (1 - near))
        return out

    def _guess(self, x, y):
        """Ground near well-sourced places is well founded. The rest is our own drawing."""
        out = np.ones(len(x))
        pts = np.column_stack([x, y])
        for rank, tree in self.sourced:
            d = tree.query(pts, distance_upper_bound=600)[0]
            out = np.minimum(out, rank + (1 - rank) * smooth((np.minimum(d, 600) - 40) / 460))
        return out


def smooth_ring(ring):
    return curves.smooth_curve(np.asarray(ring, float), True, 20)


class Layered:
    """The world with its spots. A spot's features change nothing beyond its radius."""

    def __init__(self, base, spots):
        self.base, self.spots = base, spots  # [(x, y, radius, Field)]

    def sample(self, x, y, step):
        x, y = np.asarray(x, float), np.asarray(y, float)
        h, biome, trees, s, guess = self.base.sample(x, y, step)
        for sx, sy, r, field in self.spots:
            d = np.hypot(wrap_x(x - sx), y - sy)
            idx = np.flatnonzero(d < r)
            if len(idx):
                w = smooth((r - d[idx]) / (0.4 * r))
                a = field.sample(x[idx], y[idx], step)
                h[idx], trees[idx], s[idx], guess[idx] = (blend(o[idx], n, w) for o, n in ((h, a[0]), (trees, a[2]), (s, a[3]), (guess, a[4])))
                biome[idx] = np.where(w > 0.5, a[1], biome[idx])
        return h, biome, trees, s, guess
