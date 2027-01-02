"""Side ranges. Real chains are trees, not bands: arms leave the main crest between two rivers, run down into the
plain, turn to run beside it, or stand apart as outliers.

The books give where a range runs. Where its arms lie is our invention, so an arm must fit round what they do give:
it is tried in a few ways, and dropped if none keeps clear of towns, rivers, roads, passes and the sea.
"""
import numpy as np
from scipy.ndimage import gaussian_filter1d

from curves import seg_len

TRIES = 14
# How far an arm reaches from the crest and runs on, in half widths of the range; its height and width as a share of
# the range's there; the angle at which it leaves, in degrees; and how far it turns to run alongside, 0 to 1.
KINDS = {
    "spur": dict(out=0.35, length=(1.0, 2.2), peak=(0.5, 0.8), wide=(0.24, 0.38), angle=(45, 80), turn=(0, 0.35)),
    "arm": dict(out=0.3, length=(2.2, 4.2), peak=(0.5, 0.8), wide=(0.26, 0.4), angle=(28, 55), turn=(0.2, 0.9)),
    "outlier": dict(out=1.5, length=(0.9, 2.0), peak=(0.28, 0.5), wide=(0.2, 0.34), angle=(0, 30), turn=(0.3, 1)),
}


def arms(path, seed, much, clear):
    """Lines of [x, y, peakFt, halfWidth] beside `path`, which has the same columns. `much`, 0 to 1, is how many leave
    on the left and on the right of travel; below 0.6 all are short. `clear(line)` says whether one may lie there."""
    run = np.r_[0, np.cumsum(seg_len(path))]
    half = path[:, 3].max()
    along = np.gradient(gaussian_filter1d(path[:, :2], 3, axis=0, mode="nearest"), run, axis=0)
    along /= np.hypot(*along.T)[:, None]
    found = []
    for side, share in zip((1, -1), much):
        # Roots come at uneven steps, and those of the two sides have nothing to do with each other.
        at, k = 0.5 * half, 0
        while at < run[-1] - 0.4 * half:
            dice = np.random.default_rng([seed, k, side + 1])
            k += 1
            x, y, peak, wide, ax, ay = (np.interp(at, run, c) for c in (*path.T, *along.T))
            at += wide * dice.uniform(0.35, 1.0)
            if dice.random() > share:
                continue
            names = ["spur", "spur", "outlier"] if share < 0.6 else ["spur", "arm", "arm", "outlier"]
            for _ in range(TRIES):
                kind = KINDS[names[dice.integers(len(names))]]
                line = _arm(dice, kind, [x, y], np.array([ax, ay]), side, peak, wide, 0.6 if share < 0.6 else 1)
                if clear(line):
                    found.append(line)
                    break
    return found


def _arm(dice, kind, root, ahead, side, peak, wide, short):
    def pick(name):
        return dice.uniform(*kind[name])

    def wobble(n, over):  # a smooth random line of about -1 to 1
        v = gaussian_filter1d(dice.standard_normal(n + 24), over)[12:-12]
        return v * 1.3 * np.sqrt(over)
    size = pick("length") * wide * short
    n = max(6, int(size / (0.12 * wide)))
    t = np.linspace(0, 1, n)
    angle = np.radians(pick("angle") * (1 - pick("turn") * t) + 24 * wobble(n, 5) * np.minimum(1, 4 * t))
    out = np.array([-ahead[1], ahead[0]]) * side
    way = np.cos(angle)[:, None] * ahead * dice.choice([1, -1]) + np.sin(angle)[:, None] * out
    xy = root + out * kind["out"] * wide + np.vstack([[0, 0], np.cumsum(way[:-1], axis=0)]) * size / (n - 1)
    # An arm sinks towards its end, an outlier towards both.
    fade = np.sin(np.pi * (0.12 + 0.76 * t)) ** 0.6 if kind["out"] > 1 else 1 - 0.62 * t ** 1.5
    high = pick("peak") * peak * fade * np.clip(1 + 0.25 * wobble(n, 2), 0.6, 1.4)
    return np.column_stack([xy, high, pick("wide") * wide * (0.55 + 0.45 * fade)])
