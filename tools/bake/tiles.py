"""Draws the tiles, and keeps them in out/kept/tiles, so that the next bake draws only those that come out otherwise.

A kept tile goes by a hash of all that it is drawn from: the part of the world that near.py cuts out for it, the code,
the packages, and how this machine does its sums. Nobody lists what a tile depends on, so nobody can forget something.
"""
import functools
import hashlib
import os
import random
import struct
import zlib
from pathlib import Path

import numpy as np

import kept
from field import Biome
from near import name_of, part_of

ROOT = 8192
N = 259
OFFSET = 20000
AGAIN = 1 / 25        # of the kept tiles are drawn all the same, to see that they come out as they were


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


@functools.cache
def maker():
    """Everything but the world that decides how a tile comes out."""
    return kept.code(*sorted(p.stem for p in Path(__file__).parent.glob("*.py") if p.stem not in APART and not p.stem.startswith("test_")))


APART = {"bake", "example", "preview"}  # they have no hand in a tile


def store():
    return kept.KEPT / "tiles"


def make(world, tile, fresh):
    """(PNG, which quarters hold land, where it is kept, whether it was kept before). Land in child order: south-west,
    south-east, north-west, north-east. `fresh` uses nothing kept."""
    xs, ys, step = tile_axes(*tile)
    part = part_of(world, xs, ys, step)
    name = name_of(maker(), tile, part)
    path = None if fresh else next(store().glob(f"{name[:40]}.*.png"), None)
    if path:
        data = path.read_bytes()
        _, land, tag, _ = path.name.split(".")
        if hashlib.sha256(data).hexdigest()[:20] == tag:
            if random.random() < AGAIN and encode(render(part, *tile)[0]) != data:
                raise Stale(f"Kept tile {tile} comes out otherwise when it is drawn again.")
            os.utime(path)
            return data, [c == "1" for c in land], path, True
        path.unlink()
    px, near = render(part, *tile)
    data, half = encode(px), N // 2
    land = [bool(q.any()) for q in (near[half - 1:, :half + 2], near[half - 1:, half - 1:], near[:half + 2, :half + 2], near[:half + 2, half - 1:])]
    path = store() / f"{name[:40]}.{''.join('01'[q] for q in land)}.{hashlib.sha256(data).hexdigest()[:20]}.png"
    write(path, data)
    return data, land, path, False


class Stale(Exception):
    """A kept tile is not what it should be."""


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(f".{os.getpid()}.tmp")
    tmp.write_bytes(data)
    tmp.replace(path)
