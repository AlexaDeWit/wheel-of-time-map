"""Where rivers meet the sea. Near its mouth a river runs level with the sea and its banks draw apart, until nobody can say
where one ends and the other begins. All of it is our invention: the books give no mouth a shape.

The open part is cut out of the land itself, so that tiles of every depth agree on it."""
from types import SimpleNamespace

import numpy as np

import curves
from curves import Track
from noise import fbm, smooth, wrap_x

OPEN = 3.0      # miles of water in a row before a river counts as having come to the sea, and not to a creek
JOIN = 3.0      # miles over which shore and bank melt into one line; land between them thinner than half of it is washed away
SHORT = 6.0     # miles by which the line of a river may stop short of the shore
REACH = 30.0


def find(river, shore, towns):
    """The mouth of a river that ends in the sea, or None. `river` is [[x, y, width]...] from its source, `shore` gives miles
    to the coast, above 0 on land, and `towns` are [[x, y, miles]...] that it must not wash away."""
    line = curves.roughen(river, 0, 1.0, 0)
    drawn = float(curves.seg_len(line).sum())
    # Straight on from where it was drawn to, which may be just short of the shore.
    way = line[-1, :2] - line[max(0, len(line) - 5), :2]
    on = line[-1, :2] + np.arange(1, 2 * SHORT)[:, None] * way / max(np.hypot(*way), 1e-9)
    line = np.vstack([line, np.column_stack([on, np.full(len(on), line[-1, 2])])])
    run = np.concatenate([[0], np.cumsum(curves.seg_len(line))])
    wet = np.concatenate([[False], shore(line) <= 0, [False]])
    edge = np.flatnonzero(np.diff(wet.astype(int)))  # where each stretch of water begins, and the first point past it
    sea = [(a, b) for a, b in zip(edge[::2], edge[1::2]) if b == len(line) or run[b] - run[a] > OPEN]
    if not sea or run[sea[0][0]] > drawn + SHORT:
        return None
    first, past = sea[0]
    coast, width = run[first], float(line[first, 2])
    end = min(coast + 2 + 2.5 * width, run[past - 1] - 1)  # it runs out to sea a little, and is lost there

    # The banks draw apart, but leave the towns beside them where they are.
    length = 3 + 7 * width
    half = line[:, 2] / 2 + (0.5 + 1.2 * width) * np.clip(1 + (run - coast) / length, 0, 2) ** 1.7
    for x, y, r in towns:
        half = np.minimum(half, np.maximum(np.hypot(wrap_x(line[:, 0] - x), line[:, 1] - y) - r - 0.4, line[:, 2] / 2))
    opens = float(run[np.argmax((half > line[:, 2] / 2 + 0.1) | (run >= coast))])
    part = (run > coast - length - 1) & (run <= end + 1)
    keep = run <= end
    return SimpleNamespace(line=line[keep], level=max(opens - 1 - 1.5 * width, 0.0), coast=coast, at=tuple(line[first, :2]), length=length,
                           track=Track([np.column_stack([line[part, :2], half[part], line[part, 2] / 2])], REACH))


def wash(mouths, x, y, step, s, wild=lambda x, y: 1.0):
    """Miles to the shore, once the sea has come into the mouths."""
    for m in mouths:
        q = m.track.query(x, y)
        if q is None:
            continue
        idx, d, cols, *_ = q
        half, least = cols[:, 0], cols[:, 1]
        d = d + 3 * np.maximum(d - 10, 0)  # land farther off keeps its own distance
        wave = 0.45 * fbm(x[idx], y[idx], 4.5, step, 83) * np.minimum(half - least, 1.5) * wild(x[idx], y[idx])  # no bank is ruled with a line
        off, was = d - half - wave, s[idx]
        melt = np.maximum(JOIN * smooth((half - least) / 0.6) - np.abs(off - was), 0)
        s[idx] = np.where(off < was + JOIN, np.minimum(was, off) - melt ** 2 / (4 * JOIN), was)
    return s
