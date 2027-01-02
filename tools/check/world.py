"""Checks a baked world: tiles, rivers, places and sources.

    python3 tools/check/world.py [public/world] [--against <older world.json> --target <area id or place id>]
"""
import argparse
import hashlib
import json
import math
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

N = 259
ROOT = 8192
BANKS = Path(__file__).parents[1] / "solve" / "banks.json"
LAKE, ICE = 2, 19
TILE_LIMIT = 170_000
TOTAL_LIMIT = 150_000_000
FIRST_VIEW_LIMIT = 8_000_000
AT_SEA = {"island", "other", "battlefield", "waygate"}  # may stand on ground too small to show, or in water


class Tiles:
    def __init__(self, folder, names):
        self.folder, self.names = folder, names
        with ThreadPoolExecutor() as pool:
            self.data = dict(zip(names, pool.map(self._load, names)))

    def _load(self, key):
        z, tx, ty = key.split("/")
        path = self.folder / "tiles" / z / f"{tx}_{ty}.{self.names[key]}.png"
        if not path.exists():
            return "is missing"
        raw = path.read_bytes()
        if not hashlib.sha256(raw).hexdigest().startswith(self.names[key]):
            return "does not match the hash in its name"
        px = np.asarray(Image.open(path))
        if px.shape != (N, 2 * N, 4):
            return f"has shape {px.shape}"
        h = px[:, :N, 0].astype(np.int32) * 256 + px[:, :N, 1] - 20000
        return h, px[:, N:], len(raw)

    def at(self, x, y):
        """Finest sample nearest a point: (key, height, biome)."""
        for z in range(24, -1, -1):
            size = ROOT / 2 ** z
            key = f"{z}/{math.floor(x / size)}/{math.floor(y / size)}"
            t = self.data.get(key)
            if t is not None and not isinstance(t, str):
                c = round((x % size) / size * 256) + 1
                r = 257 - round((y % size) / size * 256)
                return key, int(t[0][r, c]), int(t[1][r, c, 0])
        return None


def check_tiles(tiles, say):
    good = {}
    for key, t in tiles.data.items():
        if isinstance(t, str):
            say(f"tile {key} {t}")
        else:
            good[key] = t
    for key, (h, mask, size) in good.items():
        z, tx, ty = map(int, key.split("/"))
        if size > TILE_LIMIT:
            say(f"tile {key} is {size // 1000} KB, limit {TILE_LIMIT // 1000}")
        if z and f"{z - 1}/{tx // 2}/{ty // 2}" not in tiles.names:
            say(f"tile {key} has no parent")
        if mask[..., 0].max() > 19:
            say(f"tile {key} has an unknown ground type {mask[..., 0].max()}")
        wrong = (mask[..., 2] > 128) != (h > 0)
        if wrong.any():
            say(f"tile {key} has {int(wrong.sum())} samples where height and shore disagree")
        for east, other, a, b in ((True, good.get(f"{z}/{tx + 1}/{ty}"), slice(256, 259), slice(0, 3)),
                                  (False, good.get(f"{z}/{tx}/{ty + 1}"), slice(0, 3), slice(256, 259))):
            if other is None:
                continue
            for k, what in ((0, "heights"), (1, "masks")):
                p, q = (key_part[k][:, s] if east else key_part[k][s] for key_part, s in (((h, mask), a), (other, b)))
                if not np.array_equal(p, q):
                    say(f"tile {key} and its {'east' if east else 'north'} neighbour differ in {what}")
    total = sum(t[2] for t in good.values())
    if total > TOTAL_LIMIT:
        say(f"{total / 1e6:.0f} MB of tiles, limit {TOTAL_LIMIT / 1e6:.0f}")
    first = sum(t[2] for k, t in good.items() if k[0] == "0")
    if first > FIRST_VIEW_LIMIT / 2:
        say(f"the coarsest tiles take {first / 1e6:.1f} MB of the {FIRST_VIEW_LIMIT / 1e6:.0f} MB first view")
    return total


def check_cover(world, tiles, say):
    """No holes: every tile of z0 to z3, and z4 wherever there is land other than ice."""
    meta = world["meta"]
    for key, t in tiles.data.items():
        z, tx, ty = map(int, key.split("/"))
        if isinstance(t, str) or z >= min(4, meta["maxZoom"]):
            continue
        half = ROOT / 2 ** (z + 1)
        dry = ((t[0] > 0) & (t[1][..., 0] != ICE))[1:258, 1:258]
        for k in range(4):
            cx, cy = 2 * tx + (k & 1), 2 * ty + (k >> 1)
            if (cx + 1) * half <= meta["xMin"] or cx * half >= meta["xMax"] or (cy + 1) * half <= meta["yMin"] or cy * half >= meta["yMax"]:
                continue
            quarter = dry[slice(128, 257) if k < 2 else slice(0, 129), slice(128, 257) if k & 1 else slice(0, 129)]
            if (z < 3 or quarter.any()) and f"{z + 1}/{cx}/{cy}" not in tiles.names:
                say(f"tile {z + 1}/{cx}/{cy} is missing")


def check_records(world, tiles, say):
    meta, areas = world["meta"], {a["id"] for a in world["meta"]["areas"]}
    for group in ("places", "lines", "regions"):
        ids = [f["id"] for f in world[group]]
        for i in {i for i in ids if ids.count(i) > 1}:
            say(f"{group}: {i} is there twice")
    places = {p["id"]: p for p in world["places"]}
    for p in places.values():
        i = p["id"]
        if p["area"] not in areas:
            say(f"{i} is in unknown area {p['area']}")
        if p["stated"] and not p["src"]:
            say(f"{i} is marked as stated in the books but names no source")
        for f in p.get("fills", []):
            if f["basis"] == "history" and not f["src"]:
                say(f"{i} has a fill from history with no source: {f['what'][:50]}")
        lap = meta["xMax"] - meta["xMin"]
        x = (p["pos"][0] - meta["xMin"]) % lap + meta["xMin"]
        found = tiles.at(x, p["pos"][1])
        if not found:
            say(f"{i} lies outside every tile")
        # Coarse samples miss narrow land, so only complain where the height itself is under water.
        elif p["elevFt"] <= 0 and p["type"] not in AT_SEA:
            say(f"{i} ({p['type']}) is under water")
    for s in meta["spots"]:
        if s["placeId"] not in places:
            say(f"spot {s['placeId']} is not a place")
    for r in world["regions"]:
        if any(len(ring) < 3 for ring in r["rings"]):
            say(f"region {r['id']} has a ring with under 3 points")


def check_rivers(world, tiles, say):
    rivers = {ln["id"]: np.array(ln["points"], float) for ln in world["lines"] if ln["type"] == "river"}
    lap = world["meta"]["xMax"] - world["meta"]["xMin"]
    for i, p in rivers.items():
        if len(p) < 2:
            say(f"river {i} has under 2 points")
            continue
        up = np.diff(p[:, 2])
        if up.max(initial=0) > 0:
            k = int(np.argmax(up))
            say(f"river {i} climbs {up[k]:.0f} ft near {p[k][:2].round().tolist()}")
        x, y = (p[-1, 0] - world["meta"]["xMin"]) % lap + world["meta"]["xMin"], p[-1, 1]
        found = tiles.at(x, y)
        end, joins = p[-1, 2], False
        for j, q in rivers.items():
            gap = np.hypot((q[:, 0] - p[-1, 0] + lap / 2) % lap - lap / 2, q[:, 1] - y)
            if j != i and gap.min() < 1:
                joins = True
                if abs(q[gap.argmin(), 2] - end) > 5:
                    say(f"river {i} meets {j} {end - q[gap.argmin(), 2]:.0f} ft above its water")
        # Within a few samples of the sea counts, since the last mile may fall between samples.
        reach = ROOT / 2 ** int(found[0].split("/")[0]) / 256 * 2 if found else 0
        spots = [tiles.at(x + dx * reach, y + dy * reach) for dx in (-1, 0, 1) for dy in (-1, 0, 1)]
        water = any(s and (s[1] <= 0 and end <= 1 or s[2] == LAKE) for s in spots)
        if not joins and not water:
            say(f"river {i} ends on dry land at {p[-1][:2].round().tolist()}, {p[-1][2]:.0f} ft up")


def check_banks(world, say, banks=None):
    """Towns stand on the bank the books put them on, and not in the river. Looking downstream, left is left."""
    banks = json.loads(BANKS.read_text()) if banks is None else banks
    lines = {ln["id"]: np.array(ln["points"], float) for ln in world["lines"]}
    places = {p["id"]: p for p in world["places"]}
    for b in banks:
        if b["place"] not in places or b["river"] not in lines:
            continue  # the test world has neither
        q, at = lines[b["river"]], np.array(places[b["place"]]["pos"], float)
        a, way = q[:-1, :2], np.diff(q[:, :2], axis=0)
        t = np.clip(((at - a) * way).sum(1) / np.maximum((way ** 2).sum(1), 1e-18), 0, 1)
        off = at - a - t[:, None] * way
        k = int(np.hypot(*off.T).argmin())
        # At a bend the nearest point is a corner, so judge by the way the river runs through it.
        along = q[min(k + 2, len(q) - 1), :2] - q[max(k - 1, 0), :2] if t[k] in (0, 1) else way[k]
        if (along[0] * off[k][1] - along[1] * off[k][0] > 0) != (b["bank"] == "left"):
            say(f"{b['place']} is on the wrong bank of {b['river']}: {b['says']} ({b['src']})")
        elif np.hypot(*off[k]) < q[k, 3] / 2:
            say(f"{b['place']} stands in {b['river']}")


def sample(key, x, y):
    """Where the sample of a tile that is nearest a point lies."""
    step = ROOT / 2 ** int(key.split("/")[0]) / 256
    return round(x / step) * step, round(y / step) * step


def within(p, ring):
    hit = False
    for (ax, ay), (bx, by) in zip(ring, [*ring[1:], ring[0]]):
        if (ay > p[1]) != (by > p[1]) and p[0] < (bx - ax) * (p[1] - ay) / (by - ay) + ax:
            hit = not hit
    return hit


def check_valleys(world, tiles, say):
    """Water lies lowest: on the finest baked tiles, no river or lake stands above the land beside it. Nor does a lake lie in a pit."""
    meta = world["meta"]
    lap = meta["xMax"] - meta["xMin"]
    at = lambda x, y: tiles.at((x - meta["xMin"]) % lap + meta["xMin"], y)
    for ln in world["lines"]:
        if ln["type"] != "river" or len(ln["points"]) < 2:
            continue
        p = np.array(ln["points"], float)
        low, count, worst = 0, 0, (0, None)
        for k in range(1, len(p) - 1, 10):
            (x, y, water, width), way = p[k], p[k + 1, :2] - p[k - 1, :2]
            n = np.array([-way[1], way[0]]) / (np.hypot(*way) or 1)
            for off in (-3, -1.5, 1.5, 3):
                bank = p[k, :2] + n * (off + np.sign(off) * width / 2)
                found = at(*bank)
                # Coarser samples than depth 4 has are too far apart to tell a bank from the next hill.
                if found and int(found[0].split("/")[0]) >= 4 and found[1] > 0 and found[2] != LAKE:
                    count += 1
                    # A sample is some way off, where a mountain stream may have fallen a good deal.
                    if found[1] < water - 2 and found[1] < p[np.hypot(*(p[:, :2] - bank).T) < 4, 2].min(initial=water) - 2:
                        low += 1
                        worst = min(worst, (found[1] - water, [round(x), round(y)]), key=lambda w: w[0])
        # A lower river close by cuts through the land between, so a few spots may be under this one.
        if count and low > 0.03 * count:
            say(f"river {ln['id']} stands above {100 * low / count:.0f}% of the land beside it, by {-worst[0]:.0f} ft near {worst[1]}")
    for r in world["regions"]:
        if r["type"] == "lake" and len(r.get("levelsFt", [])) != len(r["rings"]):
            say(f"lake {r['id']} has no level for each of its rings")
            continue
        for ring, level in zip(r["rings"], r.get("levelsFt", [])) if r["type"] == "lake" else ():
            x, y = np.mean(ring, axis=0)
            places = [(x + (px - x) * k, y + (py - y) * k) for px, py in ring[::5] for k in (0, 0.5, 0.8)]
            # Tiles of depth 4 hold heights in steps of 8 ft. Their samples lie so far apart that the one nearest a small lake may be in
            # the next of its chain, which has a level of its own.
            off = [s[1] - level for p, s in ((p, at(*p)) for p in places) if s and int(s[0].split("/")[0]) >= 4 and s[2] == LAKE and abs(s[1] - level) > 5
                   and not any(other is not ring and within(sample(s[0], *p), other) for other in r["rings"])]
            if off:
                say(f"lake {r['id']} is not level: {max(off, key=abs):.0f} ft off at {round(x)}, {round(y)}")
            shore = []
            for px, py in ring[::3]:
                d = math.hypot(px - x, py - y) or 1
                s = at(px + (px - x) / d * 3, py + (py - y) / d * 3)
                if s and int(s[0].split("/")[0]) >= 4 and s[1] > 0 and s[2] != LAKE:
                    shore.append(s[1] - level)
            # Land may lead down to a river that runs lower close by, but not far below the lake.
            if len(shore) > 3 and (low := np.percentile(shore, 15)) < -40:
                say(f"lake {r['id']} stands above the land 3 miles off, by {-low:.0f} ft, at {round(x)}, {round(y)}")
            if len(shore) > 3 and np.median(shore) > 130:
                say(f"lake {r['id']} lies in a pit: the land 3 miles off its shore is {np.median(shore):.0f} ft higher, at {round(x)}, {round(y)}")


def check_against(world, old, target, say):
    """Nothing outside the target may have moved."""
    now = {p["id"]: p for p in world["places"]}
    for p in old["places"]:
        if p["area"] == target or p["id"] == target:
            continue
        q = now.get(p["id"])
        if q is None:
            say(f"{p['id']} has gone, but it is outside {target}")
        elif math.dist(p["pos"], q["pos"]) > 0.05:
            say(f"{p['id']} moved {math.dist(p['pos'], q['pos']):.1f} miles, but it is outside {target}")


def check(folder, against=None, target=None):
    folder = Path(folder)
    world = json.loads((folder / "world.json").read_text())
    problems = []
    tiles = Tiles(folder, world["meta"]["tiles"])
    total = check_tiles(tiles, problems.append)
    check_cover(world, tiles, problems.append)
    check_records(world, tiles, problems.append)
    check_rivers(world, tiles, problems.append)
    check_banks(world, problems.append)
    check_valleys(world, tiles, problems.append)
    if against:
        check_against(world, json.loads(Path(against).read_text()), target, problems.append)
    return problems, f"{len(tiles.names)} tiles, {total / 1e6:.1f} MB, {len(world['places'])} places, {len(world['lines'])} lines"


def report(found, summary):
    for f in found[:60]:
        print("  " + f)
    if len(found) > 60:
        print(f"  and {len(found) - 60} more")
    print(f"{summary}: {len(found) or 'no'} problems")
    return 1 if found else 0


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("folder", nargs="?", default="public/world")
    ap.add_argument("--against")
    ap.add_argument("--target")
    a = ap.parse_args()
    sys.exit(report(*check(a.folder, a.against, a.target)))
