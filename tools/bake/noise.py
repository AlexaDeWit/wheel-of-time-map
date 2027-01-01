"""Seeded noise that repeats once round the world, so the seam is invisible.

Every function takes `step`, the distance between samples. Octaves too fine for it fade out, so a coarse
tile shows a smooth version of the land instead of random spikes.
"""
import numpy as np

LAP = 21900.0
X_MIN = -16950.0  # mid Morenal Ocean, so that no continent is cut


def wrap_x(x):
    return x - np.floor((x - X_MIN) / LAP) * LAP


def lattice(i, j, seed):
    """Whole numbers to well mixed 32-bit values."""
    with np.errstate(over="ignore"):
        h = i.astype(np.uint32) * np.uint32(374761393) + j.astype(np.uint32) * np.uint32(668265263)
        h = h + np.uint32(seed * 2654435761 & 0xFFFFFFFF)
        h = (h ^ (h >> np.uint32(13))) * np.uint32(1274126177)
        h = (h ^ (h >> np.uint32(16))) * np.uint32(2246822519)
        return h ^ (h >> np.uint32(13))


_A = np.arange(256) * (2 * np.pi / 256)
_GX, _GY = np.cos(_A).astype(np.float32), np.sin(_A).astype(np.float32)


def noise(x, y, cell, seed):
    """Gradient noise, about -1 to 1, with features about `cell` miles across."""
    n = max(1, round(LAP / cell))
    cell = LAP / n
    u, v = x / cell, y / cell
    i, j = np.floor(u), np.floor(v)
    fu, fv = (u - i).astype(np.float32), (v - j).astype(np.float32)
    i, j = i.astype(np.int64), j.astype(np.int64)
    su = fu * fu * fu * (fu * (fu * 6 - 15) + 10)
    sv = fv * fv * fv * (fv * (fv * 6 - 15) + 10)

    def corner(di, dj):
        g = lattice((i + di) % n, j + dj, seed) & 255
        return _GX[g] * (fu - di) + _GY[g] * (fv - dj)

    a, b, c, d = corner(0, 0), corner(1, 0), corner(0, 1), corner(1, 1)
    lo = a + (b - a) * su
    return 1.5 * (lo + (c + (d - c) * su - lo) * sv)


def octaves(top, step, floor):
    """(cell, amplitude, how much of it survives at this sampling)."""
    cell, amp, k = float(top), 1.0, 0
    while cell > floor and cell > 2 * step:
        yield k, cell, amp, min(1.0, cell / (2 * step) - 1)
        cell, amp, k = cell / 2.03, amp / 2, k + 1


def fbm(x, y, top, step, seed, floor=0.02, gain=1.0):
    """Rolling ground, about -1 to 1. gain below 1 makes it smoother."""
    out = np.zeros(np.shape(x), np.float32)
    for k, cell, amp, keep in octaves(top, step, floor):
        out += noise(x, y, cell, seed + k * 101) * np.float32(0.6 * amp * keep * gain ** k)
    return out


def ridged(x, y, top, step, seed, floor=0.02):
    """Sharp crests with branching valleys, 0 to 1. Fine detail gathers on the crests, as on real mountains."""
    out = np.zeros(np.shape(x), np.float32)
    weight = np.ones(np.shape(x), np.float32)
    total = 0.0
    for k, cell, amp, keep in octaves(top, step, floor):
        r = 1 - np.abs(noise(x, y, cell, seed + k * 101)) * 1.25
        r = np.clip(r, 0, 1) ** 2
        r = 0.45 + (r - 0.45) * np.float32(keep)
        out += r * weight * np.float32(amp)
        total += amp
        weight = np.clip(r * 1.3, 0.15, 1)
    return np.clip(out / max(total, 1e-6) * 1.25, 0, 1) if total else out + 0.45


def warp(x, y, size, amount, step, seed):
    """Bends coordinates so shapes don't line up with a grid."""
    return (x + amount * fbm(x, y, size, step, seed, floor=size / 5),
            y + amount * fbm(x, y, size, step, seed + 7, floor=size / 5))


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)
