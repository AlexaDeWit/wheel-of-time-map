"""Turns world/ into the files the map loads. See docs/WORLD.md.

    python3 tools/bake/bake.py [--world world] [--out public/world] [--max-zoom N] [--jobs N]

Ends by checking the result with tools/check/world.py, and fails if anything is wrong.
"""
import argparse
import base64
import hashlib
import json
import multiprocessing as mp
import os
import struct
import sys
import time
import zlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np
from scipy.spatial import cKDTree

import curves
from field import Biome, Field, Layered, seed_of
from noise import LAP, X_MIN, wrap_x

ROOT = 8192
N = 259
OFFSET = 20000
WHOLE_WORLD = 3   # every tile exists down to here
ALL_LAND = 4      # and every tile with land in it down to here
ISLES = 6         # and those with the small islands of the open sea, which are a few miles wide, down to here


# ------------------------------------------------------------ reading
def read(path, default):
    return json.loads(path.read_text()) if path.exists() else default


def near_coast(geometry, places):
    """The places that have a say in how coasts.json is drawn. Those far inland have none, so moving one doesn't make it stale."""
    rings = [np.array(f["ring"] + f["ring"][:1], float) for f in geometry if f["kind"] == "land"]
    coast = cKDTree(np.vstack([curves.roughen(r, 0, 20, 0) for r in rings]))
    return [p for p, d in zip(places, coast.query(np.array([p["pos"] for p in places], float))[0]) if d < 250]


def coast_tag(geometry, places, lines):
    """What coasts.json was drawn from, so that a stale one is noticed."""
    told = [[{k: v for k, v in f.items() if k not in ("spurs", "bare")} for f in geometry if f["kind"] in ("land", "river", "range", "cliff")],
            [[p["type"] == "island", p["pos"]] for p in near_coast(geometry, places)], [ln["points"] for ln in lines if ln["type"] == "road"]]
    return hashlib.sha256(json.dumps(told, sort_keys=True).encode()).hexdigest()[:16]


def load_world(root):
    root = Path(root)
    skeleton = root / "skeleton"
    if not (skeleton / "geometry.json").exists():
        raise SystemExit(f"No {skeleton}/geometry.json to bake.")
    w = {"meta": read(skeleton / "meta.json", {}), "features": [], "areas": [], "spots": []}
    for key in ("places", "lines", "regions"):
        w[key] = read(skeleton / f"{key}.json", [])
    w["features"] += read(skeleton / "geometry.json", {})["features"]
    coasts = read(skeleton / "coasts.json", None)
    if coasts:
        if coasts["from"] != coast_tag(w["features"], w["places"], w["lines"]):
            raise SystemExit("world/skeleton has changed since its coasts were drawn. Run tools/solve/coasts.py.")
        for f in w["features"]:
            if f["kind"] == "land" and f["id"] in coasts["rings"]:
                f["shores"] = coasts["rings"][f["id"]]
    w["isles"] = read(skeleton / "isles.json", {}).get("isles", [])
    w["cities"] = read(root / "cities.json", {})
    # Names and sources of rivers, which geometry.json leaves to the research records.
    w["records"] = {f["id"]: f for f in read(skeleton / "merged.json", {"features": []})["features"]}
    for folder in sorted(p.parent for p in (root / "areas").glob("*/area.json")):
        w["areas"].append(read(folder / "area.json", None))
        w["features"] += read(folder / "geometry.json", {}).get("features", [])
        for key in ("places", "lines", "regions"):
            w[key] += read(folder / f"{key}.json", [])
        for spot in sorted(p.parent for p in (folder / "spots").glob("*/spot.json")):
            extra = read(spot / "geometry.json", {}).get("features", [])
            if any(f["kind"] in ("river", "lake") for f in extra):
                raise SystemExit(f"{spot}: water in a spot would be carved but not drawn. Put it in the area.")
            w["spots"].append((read(spot / "spot.json", None), extra))
    if w["meta"].get("areas"):  # an area's own file wins over the skeleton's line for it
        own = {a["id"]: a for a in w["areas"]}
        first = [own.pop(a["id"], a) for a in w["meta"]["areas"]]
        w["areas"] = first + list(own.values())
    ids = [p["id"] for p in w["places"]]
    twice = sorted({i for i in ids if ids.count(i) > 1})
    if twice:
        raise SystemExit(f"Places listed twice: {', '.join(twice)}")
    return w


def build_field(w):
    eq = w["meta"].get("equatorY", -3040)
    roads = [ln["points"] for ln in w["lines"] if ln["type"] == "road"]
    base = Field(w["features"], w["places"], eq, w["cities"], w["isles"], roads)
    at = {p["id"]: p["pos"] for p in w["places"]}
    spots = [(*at[s["placeId"]], s["radiusMiles"], Field(w["features"] + extra, w["places"], eq, w["cities"], base.isles, roads)) for s, extra in w["spots"]]
    return base, Layered(base, spots)


# ------------------------------------------------------------ tiles
def tile_axes(z, tx, ty):
    """Sample positions. Exact in floating point, so neighbours ask for identical points."""
    size = ROOT / 2 ** z
    step = size / 256
    return tx * size + (np.arange(N) - 1) * step, (ty + 1) * size - (np.arange(N) - 1) * step, step


def render(world, z, tx, ty):
    xs, ys, step = tile_axes(z, tx, ty)
    x, y = (a.ravel() for a in np.meshgrid(xs, ys))
    h, biome, trees, shore, guess = world.sample(x, y, step)
    grain = 32 if z <= 1 else 8 if z <= 4 else 1  # samples are 16 miles apart and more at 0 and 1, which every visit downloads
    v = np.round(h / grain).astype(int) * grain
    deep = h < -1500  # nobody sees the deep sea bed clearly, and coarse steps halve the download
    v[deep] = np.round(h[deep] / 64).astype(int) * 64
    # Rounding must not move land into the sea or the sea onto land.
    v = np.where(shore > 0, np.maximum(v, min(grain, 8)), np.minimum(v, -min(grain, 8))) + OFFSET
    v = np.clip(v, 0, 65535)
    px = np.zeros((N, N * 2, 4), np.uint8)
    left, right = px[:, :N], px[:, N:]
    left[..., 0], left[..., 1], left[..., 3] = (v >> 8).reshape(N, N), (v & 255).reshape(N, N), 255
    right[..., 0] = biome.reshape(N, N)
    right[..., 1] = (np.round(trees * 32) * 8).clip(0, 255).reshape(N, N)
    # Land never rounds down to exactly the shore, nor sea up to it.
    d = np.round(128 + 16 * shore / step)
    right[..., 2] = np.where(shore > 0, np.maximum(d, 129), np.minimum(d, 128)).clip(0, 255).reshape(N, N)
    right[..., 3] = (255 - (np.round(guess * 15) * 17).clip(0, 255)).reshape(N, N)
    # Ground worth a closer look: land, and the water just off it, but not the empty ice caps.
    near = (shore > -2 * step) & (biome != Biome.Ice)
    return px, near.reshape(N, N)


def encode(px):
    """A PNG, some 4% smaller than Pillow's. One filter for all rows serves these numbers better than one picked for each."""
    h, w, c = px.shape
    row = px.reshape(h, w * c).astype(np.int16)
    up = np.vstack([np.zeros((1, w * c), np.int16), row[:-1]])
    left, corner = (np.hstack([np.zeros((h, c), np.int16), a[:, :-c]]) for a in (row, up))
    near = left + up - corner
    a, b, d = abs(near - left), abs(near - up), abs(near - corner)
    paeth = np.where((a <= b) & (a <= d), left, np.where(b <= d, up, corner))
    tries = []
    for kind, guess in ((2, up), (4, paeth)):
        body = np.hstack([np.full((h, 1), kind, np.uint8), (row - guess).astype(np.uint8)]).tobytes()
        z = zlib.compressobj(9, zlib.DEFLATED, 15, 9, zlib.Z_FILTERED)
        tries.append(z.compress(body) + z.flush())
    chunk = lambda name, data: struct.pack(">I", len(data)) + name + data + struct.pack(">I", zlib.crc32(name + data))
    head = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", head) + chunk(b"IDAT", min(tries, key=len)) + chunk(b"IEND", b"")


_world = _out = None


def _bake(tile):
    px, land = render(_world, *tile)
    data = encode(px)
    tag = hashlib.sha256(data).hexdigest()[:10]
    z, tx, ty = tile
    path = _out / "tiles" / str(z) / f"{tx}_{ty}.{tag}.png"
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(f".{os.getpid()}.tmp")
        tmp.write_bytes(data)
        tmp.replace(path)
    # Which quarters of the tile hold land, in child order: south-west, south-east, north-west, north-east.
    half = N // 2
    return tile, tag, len(data), [land[half - 1:, :half + 2].any(), land[half - 1:, half - 1:].any(),
                                  land[:half + 2, :half + 2].any(), land[:half + 2, half - 1:].any()]


def touches(ring, x0, y0, x1, y1):
    """Whether a ring and a box overlap, on any lap."""
    r = np.asarray(ring, float)
    r = curves.roughen(np.vstack([r, r[:1]]), 0, max(1.0, (x1 - x0) / 8), 0)
    corners = np.array([[x0, y0], [x1, y0], [x0, y1], [x1, y1], [(x0 + x1) / 2, (y0 + y1) / 2]])
    for dx in (-LAP, 0, LAP):
        x = r[:, 0] + dx
        if ((x > x0) & (x < x1) & (r[:, 1] > y0) & (r[:, 1] < y1)).any():
            return True
        if curves.in_ring(r + [dx, 0], corners[:, 0], corners[:, 1]).any():
            return True
    return False


def wanted(z, tx, ty, land, areas, spots, meta, isles=None):
    size = ROOT / 2 ** z
    box = (tx * size, ty * size, (tx + 1) * size, (ty + 1) * size)
    if box[2] <= X_MIN or box[0] >= X_MIN + LAP or box[3] <= meta["yMin"] or box[1] >= meta["yMax"]:
        return False
    if z <= WHOLE_WORLD or (z <= ALL_LAND and land):
        return True
    if z <= ISLES and isles and isles.touches(*box):  # coarser tiles don't show the small ones
        return True
    for x, y, r, deepest in spots:
        for dx in (-LAP, 0, LAP):
            gx, gy = max(box[0] - x - dx, 0, x + dx - box[2]), max(box[1] - y, 0, y - box[3])
            if deepest >= z and gx * gx + gy * gy < r * r:
                return True
    return land and any(a["maxZoom"] >= z and touches(a["ring"], *box) for a in areas)


# ------------------------------------------------------------ world.json
def rounded(p, digits=2):
    return [round(float(v), digits) for v in p]


def sourced(f):
    """Where a line comes from, passed on only if recorded: the cards show a gap as "not recorded"."""
    return {k: f[k] for k in ("look", "src", "stated") if k in f}


def natural_line(line, calm):
    pts = np.asarray([p[:2] for p in line["points"]], float)
    if line["type"] in ("road", "wall"):
        # Every given point stays where it is: roads go through places.
        pts = curves.roughen(curves.smooth_curve(pts, False, 25), 0.09, 1.5, seed_of(line["id"]), calm)
    elif line["type"] == "cliff":
        pts = curves.natural(pts, False, 0.1, seed_of(line["id"]))
    return pts


def world_json(w, base, world, meta, tiles):
    places = w["places"]
    if places:
        pos = np.array([p["pos"] for p in places], float)
        h = world.sample(pos[:, 0], pos[:, 1], 0.05)[0]
        places = [{**p, "elevFt": round(float(e))} for p, e in zip(places, h)]
    lines = []
    known = {ln["id"]: ln for ln in w["lines"]}
    rivers = {f["id"]: f for f in w["features"] if f["kind"] == "river"}
    for i, pts in base.river_lines.items():
        pts = pts[:, [0, 1, 3, 2]].copy()  # every point, so that the water drawn lies in the bed carved
        pts[:, 2] = np.minimum.accumulate(np.round(pts[:, 2], 1))
        record = {k: v for k, v in w["records"].get(i, {}).items() if k in ("name", "importance", "confidence", "src", "stated", "look")}
        f = {"name": w["records"].get(rivers[i].get("part_of"), {}).get("name", i.replace("-", " ").title()),
             "importance": 5, **rivers[i], **record, **known.get(i, {})}
        lines.append({"id": i, "name": f["name"], "type": "river", "importance": f["importance"],
                      "confidence": f.get("confidence", "low"), **sourced(f),
                      "points": [[*rounded(p[:2]), round(float(p[2]), 1), round(float(p[3]), 3)] for p in pts]})
    nth = {}
    for f, ring in base.all_coasts:
        n = nth[f["id"]] = nth.get(f["id"], 0) + 1
        lines.append({"id": f"coast-{f['id']}" + (f"-{n}" if n > 1 else ""), "name": f.get("name", f["id"]), "type": "coast", "importance": 1,
                      "confidence": f.get("confidence", "low"), "points": [[*rounded(p, 1), 0, 0] for p in curves.simplify(ring, 1.0)]})
    for isle in base.isles.all:  # no name: nobody in the books gives them one
        for n, ring in enumerate(isle.rings):
            lines.append({"id": f"coast-wild-{isle.id}" + (f"-{n + 1}" if n else ""), "name": "", "type": "coast", "importance": 5,
                          "confidence": "low", "stated": False, "points": [[*rounded(p, 2), 0, 0] for p in curves.simplify(ring, min(0.15, 0.05 * np.ptp(ring, axis=0).max()))]})
    for ln in w["lines"]:
        if ln["type"] in ("river", "coast"):
            continue
        pts = natural_line(ln, base.calm)
        if ln["type"] == "border":
            pts = curves.roughen(pts, 0, 20, 0)
        h = world.sample(pts[:, 0], pts[:, 1], 0.25)[0]
        width = ln["points"][0][3] if len(ln["points"][0]) > 3 else 0
        lines.append({**{k: ln[k] for k in ("id", "name", "type", "importance", "confidence")}, **sourced(ln),
                      "points": [[*rounded(p), max(0, round(float(e))), width] for p, e in zip(pts, h)]})
    regions = [dict(r) for r in w["regions"]]
    for r in regions:  # lakes are drawn from the rings that were baked
        shores = [ring for i, ring in base.lake_rings.items() if i == r["id"] or i.rsplit("-", 1)[0] == r["id"]]
        if r["type"] == "lake" and shores:
            levels = {i: level for i, _, level in base.lakes}
            r["levelsFt"] = [round(levels[i], 1) for i in base.lake_rings if i == r["id"] or i.rsplit("-", 1)[0] == r["id"]]
            # A pond keeps its shape too: what may be left out goes by its size.
            r["rings"] = [[rounded(p, 2 if fine == 0.1 else 3) for p in curves.simplify(ring, fine)[:-1]] for ring in shores for fine in [min(0.1, 0.03 * np.ptp(ring, axis=0).max())]]
    # How hilly each country is, for the hills too small for the tiles that the map grows.
    cell, unit = 25, 4
    gx, gy = np.meshgrid(np.arange(round(LAP / cell)) * cell + X_MIN, np.arange(meta["yMin"], meta["yMax"] + cell, cell))
    px, py = gx.ravel(), gy.ravel().astype(float)
    hilly = base._relief(px, py, 8.0, base.ground_weights(px, py, 8.0))[0] / unit
    hilly[base.shore_miles(px, py, 8.0) < -2 * cell] = 0  # open sea has no hills, and zeros pack small
    meta["relief"] = {"cell": cell, "cols": gx.shape[1], "unitFt": unit, "data": base64.b64encode(hilly.round().clip(0, 255).astype(np.uint8).tobytes()).decode(),
                      "cities": {i: [round(x, 3), round(y, 3), round(r, 3)] for i, (x, y, r, _) in base.cities.items()}}
    meta = {**meta, "tiles": dict(sorted(tiles.items())), "areas": w["areas"], "spots": [s for s, _ in w["spots"]]}
    return {"meta": meta, "places": places, "lines": lines, "regions": regions}


def main(argv=None):
    global _world, _out
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--world", default="world")
    ap.add_argument("--out", default="public/world")
    ap.add_argument("--max-zoom", type=int, default=99)
    ap.add_argument("--jobs", type=int, default=os.cpu_count())
    a = ap.parse_args(argv)
    t0 = time.time()
    w = load_world(a.world)
    base, _world = build_field(w)
    _out = Path(a.out)
    m = w["meta"]
    if m.get("xMin", X_MIN) != X_MIN or m.get("xMax", X_MIN + LAP) != X_MIN + LAP:
        raise SystemExit(f"meta.json must run from x {X_MIN} to {X_MIN + LAP}, as tools/bake/noise.py does")
    meta = {"format": 1, "xMin": X_MIN, "xMax": X_MIN + LAP, "yMin": m.get("yMin", -8515), "yMax": m.get("yMax", 2435),
            "equatorY": m.get("equatorY", -3040), "minZoom": 0, "maxZoom": 0, "release": m.get("release", 1),
            "start": m.get("start", {"pos": [0, -90], "altitudeMiles": 30, "headingDeg": 0, "pitchDeg": -18})}
    print(f"Geometry ready in {time.time() - t0:.0f} s", flush=True)
    at = {p["id"]: p["pos"] for p in w["places"]}
    spots = [(*at[s["placeId"]], s["radiusMiles"], s["maxZoom"]) for s, _ in w["spots"]]
    todo = [(0, tx, ty, True) for tx in range(-4, 4) for ty in range(-4, 4)]
    tiles, size, z = {}, 0, 0
    with mp.get_context("fork").Pool(a.jobs) as pool:
        while todo and z <= a.max_zoom:
            batch = [t[:3] for t in todo if wanted(*t, w["areas"], spots, meta, base.isles)]
            todo, bytes_here = [], 0
            for (_, tx, ty), tag, n, land in pool.imap_unordered(_bake, batch):
                tiles[f"{z}/{tx}/{ty}"] = tag
                bytes_here += n
                todo += [(z + 1, 2 * tx + (k & 1), 2 * ty + (k >> 1), bool(land[k])) for k in range(4)]
            if batch:
                meta["maxZoom"] = z
                size += bytes_here
                print(f"z{z}: {len(batch)} tiles, {bytes_here / 1e6:.1f} MB, {time.time() - t0:.0f} s", flush=True)
            z += 1
    out = world_json(w, base, _world, meta, tiles)
    text = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    _out.mkdir(parents=True, exist_ok=True)
    (_out / "world.json").write_text(text)
    live = {f"{k.split('/')[0]}/{k.split('/')[1]}_{k.split('/')[2]}.{h}.png" for k, h in tiles.items()}
    for p in (_out / "tiles").glob("*/*"):
        if f"{p.parent.name}/{p.name}" not in live:
            p.unlink()
    for i, miles in base.drowned:
        print(f"Warning: {i} lies {miles} miles out to sea and got an islet")
    print(f"Baked {len(tiles)} tiles, {size / 1e6:.1f} MB; world.json {len(text) / 1e6:.1f} MB; {time.time() - t0:.0f} s")


    return _out


if __name__ == "__main__":
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "check"))
    import world as checker
    sys.exit(checker.report(*checker.check(main())))
