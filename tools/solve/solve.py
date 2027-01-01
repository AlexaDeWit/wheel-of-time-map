#!/usr/bin/env python3
"""Turn "west of", "two days by horse" and "on the river" into positions.

Every statement becomes a soft constraint on the vector between two points, and
all of them are solved together by robust weighted least squares with the White
Tower fixed at [0, 0]. Statements that cannot all be true end up in the report.

  python3 tools/solve/solve.py [--dir world/skeleton] [--starts 12]
  python3 tools/solve/solve.py --pin world/skeleton/places.solved.json --free baerlon,whitebridge
"""
import argparse
import json
import math
import multiprocessing as mp
import os
import pathlib

import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import splu

ROOT = pathlib.Path(__file__).resolve().parents[2]
SPEEDS = json.loads((pathlib.Path(__file__).parent / "speeds.json").read_text())
STATUTE = 5280 / 6000
WORLD = 24901 * STATUTE            # once round, in book miles
ORIGIN = "tar-valon"
FIXED = {ORIGIN, "white-tower"}
COMPASS = "N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW".split()
CONF_SIGMA = {"high": 1.0, "medium": 1.6, "low": 3.0}
PATH_SIGMA = {"high": 60, "medium": 140, "low": 280}   # for hand-estimated path corners
PRIOR = 1500                                           # weak pull that keeps loose ends finite
ROBUST = 2.0
RADIUS = {                                             # reach of a region with no outline, miles
    "nation": 190, "former-nation": 150, "continent": 1500, "ocean": 2500, "sea": 500, "bay": 90, "lake": 12,
    "forest": 60, "swamp": 50, "desert": 300, "plain": 120, "hills": 70, "blight": 400, "island-group": 120, "other": 100,
}


def vec(d):
    a = math.radians(COMPASS.index(d) * 22.5)
    return np.array([math.sin(a), math.cos(a)])


def half_angle(d):
    return 22.5 + 9 if len(d) < 3 else 11.25 + 9


# ---------------------------------------------------------------- residuals of d = feature - reference
def f_range(lo, hi):
    def f(d):
        r = math.hypot(*d)
        return np.array([min(0.0, r - lo) + max(0.0, r - hi)])
    return f


def f_target(t):
    return lambda d: np.array([d[0] - t[0], d[1] - t[1]])


def f_dir(u, half):
    """Miles by which d falls outside the cone of the given half angle round u."""
    s, c = math.sin(math.radians(half)), math.cos(math.radians(half))

    def f(d):
        along, across = d[0] * u[0] + d[1] * u[1], abs(d[0] * u[1] - d[1] * u[0])
        out = across * c - along * s
        if out <= 0:
            return np.array([0.0])
        # beyond the apex the nearest point of the cone is the reference itself
        return np.array([out if across * s + along * c > 0 else math.hypot(*d)])
    return f


class Constraint:
    """kind 'rel': combos a and b give d = a - b; f(d) / sigma is minimised."""
    __slots__ = ("a", "b", "f", "sigma", "text", "who", "src", "want")

    def __init__(self, a, b, f, sigma, text="", who=(), src=None, want=""):
        self.a, self.b, self.f, self.sigma = a, b, f, sigma
        self.text, self.who, self.src, self.want = text, who, src or [], want


class Model:
    def __init__(self, merged, overrides=None):
        self.features = {f["id"]: f for f in merged["features"]}
        self.distances = merged.get("distances", [])
        o = overrides or {}
        self.radius, self.proxy, self.members, self.void = (o.get(k, {}) for k in ("radius", "line", "members", "void"))
        self.count = {}
        for d in self.distances:
            k = self.same(d)
            self.count[k] = self.count.get(k, 0) + 1
        self.nodes, self.start, self.cons, self.skipped = {}, [], [], []
        self.shape = {}
        for f in self.features.values():
            self.shape[f["id"]] = self.make_shape(f)
        for f in self.features.values():
            self.link_paths(f)
        for f in self.features.values():
            self.add_feature(f)
        for d in self.distances:
            self.add_distance(d)

    @staticmethod
    def same(d):
        """One statement found by several researchers must not count several times."""
        return (*sorted((str(d.get("from")), str(d.get("to")))), "days" in d or "days_range" in d, d.get("route") == "cross-country")

    # ---- nodes and shapes
    def node(self, key, start=None):
        if key not in self.nodes:
            self.nodes[key] = len(self.start)
            self.start.append(None if start is None else np.array(start, float))
        return self.nodes[key]

    def make_shape(self, f):
        i, kind = f["id"], f["kind"]
        if i in self.void:
            return ("void", [])
        if i in self.members:
            return ("multi", self.members[i])
        if i in self.proxy and all(p in self.features for p in self.proxy[i]):
            return ("line", [self.node(p if self.features[p]["kind"] == "place" else f"{i}@{p}", self.features[p].get("pos"))
                             for p in self.proxy[i]])
        area = kind == "region" and f.get("outline")
        path = f.get("outline") if area else f.get("path") if kind != "place" else None
        if path and len(path) > 1:
            ns = []
            for k, e in enumerate(path):
                if isinstance(e, str) and self.features.get(e, {}).get("kind") == "place":
                    ns.append(self.node(e, self.features[e].get("pos")))
                elif isinstance(e, list) and len(e) >= 2 and all(isinstance(v, (int, float)) for v in e[:2]):
                    ns.append(self.node(f"xy:{e[0]},{e[1]}", e[:2]))  # corners given twice stay shared
                else:
                    ns.append(self.node(f"{i}#{k}"))
            return ("poly" if area else "line", ns)
        if kind == "region":
            return ("disc", self.node(i, f.get("pos")), self.radius.get(i) or RADIUS.get(f["type"], 100))
        return ("pt", self.node(i, f.get("pos")))

    def link_paths(self, f):
        s = self.shape[f["id"]]
        if s[0] not in ("line", "poly"):
            return
        if f["id"] in self.proxy:
            for p in self.proxy[f["id"]]:
                key = f"{f['id']}@{p}"
                if key in self.nodes:
                    self.relation(lambda P, n=self.nodes[key]: [(n, 1.0)], key, {"how": "on", "to": p, "confidence": "medium", "stated": False})
            return
        path = f.get("path") if s[0] == "line" else f.get("outline")
        sig = f.get("pos_err") or PATH_SIGMA.get(f["confidence"], 280)
        who = (f["id"],)
        for k, (n, e) in enumerate(zip(s[1], path)):
            me = lambda P, n=n: [(n, 1.0)]
            if isinstance(e, list):
                self.cons.append(Constraint(me, None, f_target(e), sig, f"{f['id']} passes {e}", who, f["src"], "estimate"))
            elif isinstance(e, dict) and e.get("near") in self.shape:
                self.relation(me, f["id"], {"how": "near", **{x: v for x, v in e.items() if x != "near"}, "to": e["near"],
                                            "confidence": f["confidence"], "stated": f["stated"], "src": f["src"]})
            elif isinstance(e, str) and e in self.shape and self.features[e]["kind"] != "place":
                self.relation(me, f["id"], {"how": "on", "to": e, "confidence": f["confidence"], "stated": f["stated"], "src": f["src"]})
            elif not isinstance(e, str) or e not in self.shape:
                self.skipped.append(f"{f['id']}: path point {e}")
        # a course may wander but does not double back between the places it is known to touch
        for a, b, c in zip(s[1], s[1][1:], s[1][2:]) if s[0] == "line" else ():
            def chord(P, a=a, b=b, c=c):
                u, v = math.hypot(*(P[b] - P[a])), math.hypot(*(P[c] - P[b]))
                t = u / max(u + v, 1e-6)
                return [(a, 1 - t), (c, t)]
            self.cons.append(Constraint(lambda P, b=b: [(b, 1.0)], chord, f_range(0, 120), 150, f"course of {f['id']}", who, f["src"], "shape"))
        # estimated corners keep their outline when something moves them
        for (n, e), (m, g) in zip(zip(s[1], path), list(zip(s[1], path))[1:]):
            if isinstance(e, list) and isinstance(g, list):
                step = (g[0] - e[0], g[1] - e[1])
                self.cons.append(Constraint(lambda P, m=m: [(m, 1.0)], lambda P, n=n: [(n, 1.0)], f_target(step),
                                            20 + 0.12 * math.hypot(*step), f"shape of {f['id']}", who, f["src"], "shape"))

    def centre(self, i):
        s = self.shape[i]
        if s[0] == "multi":
            parts = [self.centre(m) for m in s[1]]
            return lambda P: [(n, w / len(parts)) for p in parts for n, w in p(P)]
        if s[0] in ("pt", "disc"):
            return lambda P: [(s[1], 1.0)]
        w = 1 / len(s[1])
        return lambda P: [(n, w) for n in s[1]]

    def nearest(self, i, other, part=None):
        """Point of shape i nearest to the combo `other`, as weights on nodes."""
        s = self.shape[i]
        if s[0] == "multi":
            parts = [self.nearest(m, other) for m in s[1]]
            return lambda P: min((p(P) for p in parts), key=lambda c: math.hypot(*(value(P, c) - value(P, other(P)))))
        if s[0] == "pt":
            return lambda P: [(s[1], 1.0)]
        if s[0] == "disc":
            def disc(P):
                q = value(P, other(P)) - P[s[1]]
                r = math.hypot(*q)
                return [(s[1], 1.0)] if r < 1e-9 else [(s[1], 1.0), (None, q * min(1.0, s[2] / r))]
            return disc
        ns = s[1] if part is None else part
        closed = s[0] == "poly" and part is None

        def near(P):
            q = value(P, other(P))
            A = P[ns]
            if len(ns) == 1:
                return [(ns[0], 1.0)]
            B = np.roll(A, -1, 0) if closed else A[1:]
            A = A if closed else A[:-1]
            if closed and inside(q, A, B):
                return [(None, q)]
            e = B - A
            t = np.clip(((q - A) * e).sum(1) / np.maximum((e * e).sum(1), 1e-9), 0, 1)
            k = int(np.argmin(((A + e * t[:, None] - q) ** 2).sum(1)))
            return [(ns[k], 1 - t[k]), (ns[(k + 1) % len(ns)], t[k])]
        return near

    def edge(self, i, other):
        """Like nearest, but on the boundary even when the other point is inside."""
        s = self.shape[i]
        if s[0] == "disc":
            def disc(P):
                q = value(P, other(P)) - P[s[1]]
                r = max(math.hypot(*q), 1e-6)
                return [(s[1], 1.0), (None, q * s[2] / r)]
            return disc
        if s[0] == "poly":
            ring = s[1] + s[1][:1]
            return self.nearest(i, other, ring)
        return self.nearest(i, other)

    # ---- statements
    def sigma(self, r, base):
        return r.get("_share", 1.0) * base * CONF_SIGMA.get(r.get("confidence"), 3.0) * (1.0 if r.get("stated") else 1.7)

    def add_feature(self, f):
        i = f["id"]
        if self.shape[i][0] == "void":
            return
        if i != ORIGIN and self.shape[i][0] in ("pt", "disc"):
            for e in f.get("estimates") or ([f] if isinstance(f.get("pos"), list) else []):
                # the distances file averaged both printed maps and fitted them to the stated distances,
                # so it is the frame. Seanchan and Shara have only the far-lands reading; the others read one map
                sig = (e.get("pos_err") or 300) * {"distances": 0.2, "far-lands": 0.5}.get(e.get("file"), 2.0)
                self.cons.append(Constraint(self.centre(i), None, f_target(e["pos"]), max(sig, 2),
                                            f"{i} estimated at {e['pos']} by {e.get('file', '')}", (i,), f["src"], "estimate"))
        rels = list(f.get("rel") or [])
        if f.get("region") and not any(r.get("how") in ("in", "borders") and r.get("to") == f["region"] for r in rels):
            rels.append({"how": "in", "to": f["region"], "_wide": True, "confidence": f["confidence"], "stated": f["stated"], "src": f["src"]})
        if f["kind"] == "region" and isinstance(f.get("bounds"), dict):
            for side, ids in f["bounds"].items():
                if side in COMPASS:
                    for b in ids if isinstance(ids, list) else [ids]:
                        # the bound lies on that side, so this feature lies opposite
                        rels.append({"how": "borders", "to": b, "dir": COMPASS[(COMPASS.index(side) + 8) % 16],
                                     "confidence": f["confidence"], "stated": f["stated"], "src": f["src"]})
        for r in rels:
            self.relation(None, i, r)
        if f.get("tributary_of") in self.shape and self.shape[i][0] == "line":
            end = self.shape[i][1][-1]
            self.relation(lambda P: [(end, 1.0)], i, {"how": "on", "to": f["tributary_of"], "confidence": f["confidence"],
                                                      "stated": f["stated"], "src": f["src"]})

    def miles(self, r):
        """Straight-line (low, high) in book miles, or None."""
        unit = STATUTE if r.get("unit") == "statute-mile" else 1.0
        mode = r.get("mode") or "horse"
        route = r.get("route") or ("straight" if r.get("days") is None and r.get("days_range") is None
                                   else SPEEDS["default_route"].get(mode, "road"))
        wind = SPEEDS["winding"].get(route, 1.2)
        if r.get("miles_range"):
            lo, hi = r["miles_range"]
            return lo * unit / wind, hi * unit / wind
        if r.get("leagues_range"):
            lo, hi = r["leagues_range"]
            return lo * 4 / wind, hi * 4 / wind
        if r.get("leagues_min") or r.get("leagues_max"):
            return (r.get("leagues_min") or 0) * 4 / wind, (r.get("leagues_max") or 5000) * 4 / wind
        for k, m in (("miles", unit), ("leagues", 4.0)):
            v = r.get(k)
            if isinstance(v, (int, float)):
                return v * m * 0.95 / wind, v * m * 1.05 / wind
            if isinstance(v, list):
                return v[0] * m / wind, v[1] * m / wind
        days = r.get("days_range") or r.get("days")
        if days:
            lo, hi = days if isinstance(days, list) else (max(days - 0.5, days * 0.8), days + 0.25)
            slow, _, fast = SPEEDS["miles_per_day"].get(mode, SPEEDS["miles_per_day"]["horse"])
            return lo * slow / wind, hi * fast / wind
        return None

    def relation(self, me, i, r):
        """me: combo for the point that is related; None means feature i itself."""
        how, to = r.get("how"), r.get("to")
        targets = to if isinstance(to, list) else [to]
        if any(t not in self.shape for t in targets):
            self.skipped.append(f"{i} {how} {to}")
            return
        mine = self.shape.get(i, ("pt", None))
        if "void" in (mine[0], *(self.shape[t][0] for t in targets)):
            return
        if how in ("in", "near", "borders") and any(t in self.proxy for t in targets) and mine[0] == "pt":
            how = "sea"  # an island or a loose "by the sea" says little about the line of the coast
        if i in self.proxy or (any(t in self.proxy for t in targets) and self.features.get(i, {}).get("files") == ["far-lands"]):
            return  # a stand-in coast covers the Westlands only
        if how == "sea" or (how == "in" and to in self.proxy):
            return
        if me is None and r.get("dir") in COMPASS and self.shift(targets[0], i, r["dir"]) is not None:
            return  # true only across the empty ocean; the distance record covers it
        if how == "between" and len(targets) == 2:
            p = me or self.centre(i)
            a, b = (self.nearest(t, p) for t in targets)

            def seg(P):
                A, B, q = value(P, a(P)), value(P, b(P)), value(P, p(P))
                t = float(np.clip((q - A) @ (B - A) / max((B - A) @ (B - A), 1e-9), 0.12, 0.88))
                return [(n, w * (1 - t)) if n is not None else (None, w * (1 - t)) for n, w in a(P)] + [(n, w * t) for n, w in b(P)]
            self.add(p, seg, f_range(0, 5), self.sigma(r, 25), i, r)
            return
        to = targets[0]
        if to == i:
            return
        miles, u = self.miles(r), r.get("dir")
        u = u if u in COMPASS else None
        # an end of a line feature
        if me is None and how in ("mouth", "source") and mine[0] == "line":
            n = mine[1][-1 if how == "mouth" else 0]
            me, how = (lambda P: [(n, 1.0)]), "on"
        if me is None and how in ("north-end", "south-end") and mine[0] == "line" and self.shape[to][0] != "line":
            sgn = 1 if how == "north-end" else -1
            me = lambda P: [(max(mine[1], key=lambda n: sgn * P[n][1]), 1.0)]
            how = "on"
        big = me is None and mine[0] != "pt"
        ref = self.shape[to]
        if how in ("mouth", "source", "north-end", "south-end"):
            p = me or self.centre(i)
            if ref[0] == "line" and how in ("mouth", "source"):
                n = ref[1][-1 if how == "mouth" else 0]
                t = lambda P: [(n, 1.0)]
            elif ref[0] in ("line", "poly"):
                sgn = 1 if how == "north-end" else -1
                t = lambda P: [(max(ref[1], key=lambda n: sgn * P[n][1]), 1.0)]
            elif ref[0] == "disc":
                off = np.array([0, ref[2] * (0.9 if how == "north-end" else -0.9)]) if how.endswith("end") else np.zeros(2)
                t = lambda P: [(ref[1], 1.0), (None, off)]
            else:
                t = self.centre(to)
            if me is None and mine[0] in ("line", "poly", "multi"):
                p = self.nearest(i, t)
            self.add(p, t, f_range(0, 5), self.sigma(r, 15), i, r)
            return
        if how in ("upstream", "downstream"):
            p = me or self.centre(i)
            part = None
            if ref[0] == "pt":
                for s in self.shape.values():  # a river whose course includes the reference
                    if s[0] == "line" and ref[1] in s[1] and mine[0] == "pt" and self.on_line(i, s):
                        k = s[1].index(ref[1])
                        part = (s[1][:k + 1] if how == "upstream" else s[1][k:])
                        break
            if part and len(part) > 1:
                hold = next(j for j, s in self.shape.items() if s[0] == "line" and ref[1] in s[1] and self.on_line(i, s))
                self.add(p, self.nearest(hold, p, part), f_range(0, 3), self.sigma(r, 12), i, r)
            lo, hi = miles or (3, 400)
            self.add(p, self.centre(to), f_range(lo, hi), self.sigma(r, 15 + 0.12 * hi if miles else 60), i, r)
            return
        if big:
            near_to = self.nearest(to, self.centre(i)) if ref[0] != "pt" else self.centre(to)
            p = self.nearest(i, near_to)
            p_edge = self.edge(i, near_to)
        else:
            p = p_edge = me or self.centre(i)
        if how == "borders":
            t = self.edge(to, p_edge)
            if not (big and "disc" in (mine[0], ref[0])):  # a country drawn as a circle has no real border to touch
                self.add(p_edge, t, f_range(0, 5), self.sigma(r, 20 if not big else 40), i, r)
            if u:
                self.add(*self.facing(i, to, p, big),
                         f_dir(vec(u), half_angle(u) + 15), self.sigma(r, 40), i, r)
            return
        if how == "in":
            if big:  # keep the middle of a region or range inside its container
                p = self.centre(i)
            self.add(p, self.nearest(to, p), f_range(0, 60 if ref[0] == "pt" and (r.get("_wide") or self.features[to]["type"] == "pass") else 1), self.sigma(r, 80 if ref[0] == "disc" else 12), i, r)
            if u:
                self.add(p, self.centre(to), f_dir(vec(u), half_angle(u) + 15), self.sigma(r, 25), i, r)
            if miles:
                self.add(p, self.centre(to), f_range(*miles), self.sigma(r, 8 + 0.08 * miles[1]), i, r)
            return
        t = self.nearest(to, p)
        if how == "on":
            self.add(p, t, f_range(0, 1), self.sigma(r, 4 if not big else 25), i, r)
            if u and ref[0] != "line":  # for a river, dir names the bank, which matters when drawing
                self.add(p, self.centre(to), f_dir(vec(u), half_angle(u) + 15), self.sigma(r, 25), i, r)
            return
        if how == "near" and not miles:
            self.add(p, t, f_range(0, 25), self.sigma(r, 15), i, r)
        if miles:
            if how == "direction" and ref[0] == "disc":  # said from the edge of a country, not from inside it
                reach = 0.7 * ref[2] + (0.7 * mine[2] if big and mine[0] == "disc" else 0)
                self.add(self.centre(i) if big else p, self.centre(to), f_range(miles[0] + reach, miles[1] + reach + 0.6 * ref[2]),
                         self.sigma(r, 10 + 0.06 * miles[1]), i, r)
            else:
                self.add(p, t, f_range(*miles), self.sigma(r, 4 + 0.06 * miles[1]), i, r)
        if u:
            self.add(*self.facing(i, to, p, big), f_dir(vec(u), half_angle(u) + (12 if big or ref[0] in ("disc", "poly") else 0)),
                     self.sigma(r, 12 + (0.1 * miles[1] if miles else 8)), i, r)
            if how == "direction" and not miles:
                self.add(p, t, f_range(8, 1e9), self.sigma(r, 8), i, r)

    def size(self, i):
        s = self.shape[i]
        if s[0] == "pt":
            return 0
        if s[0] == "disc":
            return s[2]
        ps = [self.start[n] for n in s[1] if self.start[n] is not None] if s[0] != "multi" else []
        return max((math.hypot(*(p - q)) for p in ps for q in ps), default=300) / 2

    def facing(self, i, to, p, big):
        """Ends of the vector a compass word describes: the middle of the smaller thing, and
        the part of the larger thing that faces it. "North of Saldaea" is not said from the middle of the Blight."""
        mine = self.centre(i) if big else p
        if self.size(i) > self.size(to) and big:
            return self.nearest(i, self.centre(to)), self.centre(to)
        if self.shape[to][0] == "disc":
            return mine, self.centre(to)
        return mine, self.nearest(to, mine)

    def on_line(self, i, s):
        if self.shape[i][0] == "pt" and self.shape[i][1] in s[1]:
            return True
        return any(self.shape.get(r["to"]) is s for r in self.features[i].get("rel") or []
                   if isinstance(r.get("to"), str) and r.get("how") == "on")

    def add_distance(self, d):
        a, b = d.get("from"), d.get("to")
        if a not in self.shape or b not in self.shape:
            self.skipped.append(f"distance {a} to {b}")
            return
        if a == b or d.get("ignored") or "void" in (self.shape[a][0], self.shape[b][0]):
            return
        d = {**d, "_share": math.sqrt(self.count[self.same(d)])}
        miles, u = self.miles(d), d.get("dir") if d.get("dir") in COMPASS else None
        pa = self.nearest(a, self.centre(b))
        pb = self.nearest(b, pa)
        shift = self.shift(a, b, u) if u else None
        if shift is not None:
            va, vb = self.centre(a), self.centre(b)
            far = self.nearest(b, lambda P: va(P) + [(None, -shift)])
            pa = self.nearest(a, lambda P: vb(P) + [(None, shift)])
            pb = lambda P: far(P) + [(None, shift)]
        text = f"{a} to {b}"
        if miles:
            self.add(pb, pa, f_range(*miles), self.sigma(d, 4 + 0.06 * miles[1]), text, d)
        if u:
            self.add(pb, pa, f_dir(vec(u), half_angle(u) + 5), self.sigma(d, 15 + (0.1 * miles[1] if miles else 10)), text, d)

    def shift(self, a, b, u):
        """Across the empty ocean the short way leaves one side of the plane and enters
        the other. Offset to add to b, or None when b is simply where it seems."""
        ux, sa, sb = vec(u)[0], self.rough(a), self.rough(b)
        if sa is None or sb is None or abs(ux) < 0.5 or (sb - sa)[0] * ux >= 0 or abs((sb - sa)[0]) < WORLD / 2:
            return None
        return np.array([math.copysign(WORLD, ux), 0.0])

    def rough(self, i):
        s = self.shape[i]
        if s[0] in ("multi", "void"):
            ps = [self.rough(m) for m in s[1]]
            return np.mean([p for p in ps if p is not None], 0) if any(p is not None for p in ps) else None
        ps = [self.start[n] for n in (s[1] if isinstance(s[1], list) else [s[1]]) if self.start[n] is not None]
        if ps:
            return np.mean(ps, 0)
        inside_it = [self.rough(f["id"]) for f in self.features.values()
                     if f.get("region") == i and self.shape[f["id"]][0] != "disc"]
        inside_it = [p for p in inside_it if p is not None]
        return np.mean(inside_it, 0) if inside_it else None

    def add(self, a, b, f, sigma, who, r):
        self.cons.append(Constraint(a, b, f, sigma, describe(who, r), (who, r.get("to")), r.get("src"), "statement"))


def describe(who, r):
    bits = [who]
    if "how" in r:
        to = r.get("to")
        bits += [r["how"], *(["dir " + r["dir"]] if r.get("dir") else []), "of" if r["how"] == "direction" else "", " and ".join(to) if isinstance(to, list) else str(to)]
    elif r.get("dir"):
        bits.append(r["dir"])
    for k in ("miles", "miles_range", "leagues", "leagues_range", "leagues_min", "leagues_max", "days", "days_range", "mode", "route", "unit"):
        if r.get(k) not in (None, [], ""):
            bits.append(f"{k.replace('_', ' ')} {r[k]}")
    bits.append("(stated)" if r.get("stated") else "(inferred)")
    return " ".join(b for b in bits if b)


def value(P, combo):
    x = y = 0.0
    for n, w in combo:
        if n is None:
            x += w[0]
            y += w[1]
        else:
            x += P[n, 0] * w
            y += P[n, 1] * w
    return np.array([x, y])


def inside(q, A, B):
    up = (A[:, 1] > q[1]) != (B[:, 1] > q[1])
    if not up.any():
        return False
    A, B = A[up], B[up]
    return bool(((A[:, 0] + (q[1] - A[:, 1]) * (B[:, 0] - A[:, 0]) / (B[:, 1] - A[:, 1])) > q[0]).sum() % 2)


def d_of(c, P):
    ca = c.a(P)
    cb = c.b(P) if c.b else []
    d = value(P, ca) - value(P, cb)
    return d, ca, cb


def loss(z, c):
    return c * c * np.log1p((z / c) ** 2)


def total(cons, P, P0, rob=ROBUST):
    s = sum(loss(np.linalg.norm(c.f(d_of(c, P)[0])) / c.sigma, rob) for c in cons)
    return s + (((P - P0) / PRIOR) ** 2).sum()


def system(cons, P, P0, free, rob=ROBUST):
    n = len(P)
    I, J, V, g = [], [], [], np.zeros(2 * n)
    h = 1e-3
    for c in cons:
        d, ca, cb = d_of(c, P)
        r = c.f(d) / c.sigma
        w = 1 / (1 + (r @ r) / rob ** 2)
        wt = {}
        for combo, sg in ((ca, 1), (cb, -1)):
            for k, v in combo:
                if k is not None and free[k]:
                    wt[k] = wt.get(k, 0) + sg * v
        if not wt or not r.any():
            continue
        D = np.stack([(c.f(d + (h, 0)) - c.f(d - (h, 0))) / (2 * h), (c.f(d + (0, h)) - c.f(d - (0, h))) / (2 * h)], 1) / c.sigma
        G, H = w * D.T @ r, w * D.T @ D
        for k, v in wt.items():
            g[2 * k:2 * k + 2] += v * G
            for m, q in wt.items():
                for x in (0, 1):
                    for y in (0, 1):
                        I.append(2 * k + x)
                        J.append(2 * m + y)
                        V.append(v * q * H[x, y])
    g += ((P - P0) / PRIOR ** 2).ravel()
    H = coo_matrix((V, (I, J)), (2 * n, 2 * n)).tocsc() + diags(np.full(2 * n, 1 / PRIOR ** 2)).tocsc()
    return H, g


def minimise(cons, P, free, iters=120, rob=ROBUST):
    P0, lam = P.copy(), 1e-3
    mask = np.repeat(free, 2)
    cost = total(cons, P, P0, rob)
    for _ in range(iters):
        H, g = system(cons, P, P0, free, rob)
        g = np.where(mask, g, 0)
        for _ in range(8):
            step = -splu((H + diags(np.where(mask, lam / 100 + lam * H.diagonal(), 1e9))).tocsc()).solve(g)
            Q = P + step.reshape(-1, 2)
            new = total(cons, Q, P0, rob)
            if new < cost:
                break
            lam *= 6
        else:
            return P, cost
        done = cost - new < 1e-5 * cost + 1e-6
        P, cost, lam = Q, new, max(lam / 4, 1e-6)
        if done:
            break
    return P, cost


def initial(model, rng, jitter):
    """Spread outward from what is known, stepping along the statements."""
    n = len(model.start)
    P = np.full((n, 2), np.nan)
    for k, s in enumerate(model.start):
        if s is not None:
            P[k] = s
    if ORIGIN in model.shape:
        P[model.shape[ORIGIN][1]] = 0
    for _ in range(60):
        todo = np.isnan(P[:, 0])
        if not todo.any():
            break
        offers = {}
        Z = np.where(np.isnan(P), 0, P)
        for c in model.cons:
            ca, cb = c.a(Z), c.b(Z) if c.b else []
            ka = {k for k, _ in ca if k is not None}
            kb = {k for k, _ in cb if k is not None}
            ua, ub = [k for k in ka if todo[k]], [k for k in kb if todo[k]]
            if bool(ua) == bool(ub):
                continue
            # known side, and an offset that satisfies the statement
            base = value(Z, cb if ua else ca)
            best, best_v = np.zeros(2), 1e18
            for r in (0, 20, 60, 150, 400, 1000):
                for a in range(0, 360, 45):
                    o = r * np.array([math.sin(math.radians(a)), math.cos(math.radians(a))])
                    v = np.linalg.norm(c.f(o)) + 0.02 * r
                    if v < best_v:
                        best, best_v = o, v
            at = base + best if ua else base - best
            for k in ua or ub:
                offers.setdefault(k, []).append((at, 1 / c.sigma))
        if not offers:
            break
        for k, o in offers.items():
            P[k] = np.average([x for x, _ in o], 0, [w for _, w in o])
    lost = np.isnan(P[:, 0])
    P[lost] = 0
    P += rng.normal(0, 1, P.shape) * (jitter + 1.0)
    return P, lost


_job = None


def descend(P):
    cons, free = _job
    for rob, iters in ((60, 15), (12, 20), (5, 20)):  # hear everyone out first, then set outliers aside
        P, _ = minimise(cons, P, free, iters, rob)
    P, cost = minimise(cons, P, free)
    return cost, P


def solve(model, starts=12, pin=None, free_ids=None, seed=7):
    rng = np.random.default_rng(seed)
    free = np.ones(len(model.start), bool)
    for i in FIXED & model.shape.keys():
        free[model.shape[i][1]] = False
    held = {}
    if pin:
        for k, p in pin.get("nodes", {}).items():
            if k in model.nodes and k.split("#")[0] not in free_ids:
                held[model.nodes[k]] = p
                free[model.nodes[k]] = False
    begin = []
    for k in range(starts):
        P, lost = initial(model, rng, 0 if k == 0 else 60)
        for n, p in held.items():
            P[n] = p
        for i in FIXED & model.shape.keys():
            P[model.shape[i][1]] = 0
        begin.append(P)
    global _job
    _job = (model.cons, free)
    if starts > 1 and len(model.cons) > 400 and "fork" in mp.get_all_start_methods():
        with mp.get_context("fork").Pool(min(starts, os.cpu_count() or 1)) as pool:
            runs = pool.map(descend, begin)
    else:
        runs = [descend(P) for P in begin]
    runs.sort(key=lambda x: x[0])
    cost, P = runs[0]
    H, _ = system(model.cons, P, P, free)
    # Satisfied ranges push on nothing, so measure slack by sampling how far each node drifted between good runs too.
    cov = splu(H.tocsc() + diags(np.repeat(np.where(free, 0, 1e9), 2)).tocsc())
    err = np.zeros(len(P))
    near = [Q for c, Q in runs if c < cost * 1.15 + 3]
    var = np.maximum(np.diag(cov.solve(np.eye(2 * len(P)))), 0)
    err[free] = np.sqrt((var[0::2] + var[1::2]) / 2)[free]
    spread = np.sqrt(((np.array(near) - np.mean(near, 0)) ** 2).sum(2).mean(0)) if len(near) > 1 else np.zeros(len(P))
    return P, np.hypot(np.minimum(err, 600), spread), lost, [c for c, _ in runs]


def is_loose(model, f):
    """True when nothing but a country, a wood or the like says where a place is."""
    if f.get("estimates") or any(i == f["id"] for l in model.features.values() for i in l.get("path") or [] if isinstance(i, str)):
        return False
    if any(f["id"] in (d.get("from"), d.get("to")) for d in model.distances):
        return False
    return not any(r.get("how") != "in" or r.get("dir") or model.shape.get(str(r.get("to")), "pt")[0] == "pt" for r in f.get("rel") or [])


def output(model, P, err, lost, pin=None, free_ids=()):
    feats = {}
    for i, f in sorted(model.features.items()):
        s = model.shape[i]
        if s[0] in ("multi", "void"):
            continue
        ns = s[1] if isinstance(s[1], list) else [s[1]]
        o = {"kind": f["kind"], "type": f["type"], "pos": [round(float(v), 1) for v in P[ns].mean(0)], "posErr": round(float(err[ns].mean()), 0)}
        was = (pin or {}).get("features", {}).get(i)
        if was and i not in free_ids and err[ns].max() < 0.01:  # rounding leaves a trace of spread
            o |= {k: was[k] for k in ("pos", "posErr") if k in was}  # held still: no surer than before, and not rounded twice
        if s[0] == "disc":
            o["radius"] = s[2]
        elif s[0] in ("line", "poly"):
            o["points"] = [[round(float(v), 1) for v in P[n]] for n in ns]
            if was and i not in free_ids and err[ns].max() < 0.01 and len(was.get("points", [])) == len(ns):
                o["points"] = was["points"]
        if lost[ns].all():
            o["unplaced"] = True
        if s[0] == "pt" and i != ORIGIN and is_loose(model, f):
            o["loose"] = True  # only a container is known: spread by hand or by the skeleton
        feats[i] = o
    return {"format": 1, "unit": "book mile", "origin": ORIGIN, "features": feats,
            "nodes": {k: [round(float(v), 2) for v in P[n]] for k, n in model.nodes.items()}}


def report(model, P, err, lost, costs):
    rows = []
    for c in model.cons:
        if c.want == "shape":
            continue
        d, *_ = d_of(c, P)
        r = float(np.linalg.norm(c.f(d)))
        if r / c.sigma > 1:
            rows.append((r / c.sigma, r, d, c))
    rows.sort(key=lambda x: -x[0])
    o = ["# Position report", "", f"{len(model.features)} features, {len(model.cons)} constraints, fit cost {costs[0]:.1f} (starts: {', '.join(f'{c:.0f}' for c in costs)}).", "",
         "## Statements that cannot all be true", "",
         "Strain is the miss divided by how loosely the statement was read. Above 2 the solver has mostly set the statement aside.", ""]
    for z, r, d, c in rows:
        books = "; ".join(dict.fromkeys(f"{s.get('book')} {s.get('ch', '')}".strip() for s in c.src if isinstance(s, dict)))
        o.append(f"- **{z:.1f}** {c.text}: off by {r:.0f} miles, solved {math.hypot(*d):.0f} miles {COMPASS[round(math.degrees(math.atan2(d[0], d[1])) / 22.5) % 16]}. {books}")
    o += ["", "## Statements skipped because an id is undefined", ""] + ([f"- {s}" for s in model.skipped] or ["None."])
    gone = [i for i, s in model.shape.items() if s[0] not in ("multi", "void") and lost[s[1]].all()]
    o += ["", "## Nothing says where these are", ""] + ([f"- {i}" for i in gone] or ["None."])
    loose = sorted(((err[s[1]], i) for i, s in model.shape.items() if s[0] == "pt" and not lost[s[1]]), reverse=True)[:40]
    o += ["", "## Loosest places", ""] + [f"- {i}: {e:.0f} miles" for e, i in loose]
    return "\n".join(o) + "\n"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dir", type=pathlib.Path, default=ROOT / "world/skeleton")
    ap.add_argument("--starts", type=int, default=12)
    ap.add_argument("--pin", type=pathlib.Path, help="earlier solution; everything in it stays put except --free")
    ap.add_argument("--free", default="", help="comma-separated ids allowed to move")
    a = ap.parse_args()
    over = pathlib.Path(__file__).parent / "shapes.json"
    model = Model(json.loads((a.dir / "merged.json").read_text()), json.loads(over.read_text()) if over.exists() else {})
    pin = json.loads(a.pin.read_text()) if a.pin else None
    free = set(filter(None, a.free.split(",")))
    P, err, lost, costs = solve(model, a.starts, pin, free)
    out = output(model, P, err, lost, pin, free)
    (a.dir / "places.solved.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")).replace('},"', '},\n"') + "\n")
    (a.dir / "solve-report.md").write_text(report(model, P, err, lost, costs))
    print(f"{len(model.features)} features, {len(model.cons)} constraints, costs {[round(float(c), 1) for c in costs]}, skipped {len(model.skipped)}, unplaced {int(lost.sum())}")


if __name__ == "__main__":
    main()
