"""What one bake leaves behind for the next, in out/kept. Each piece goes by a hash of all that it was made from."""
import ast
import functools
import hashlib
import multiprocessing as mp
import os
import sys
import zlib
from pathlib import Path

import numpy as np
import scipy

KEPT = Path(__file__).resolve().parent.parent.parent / "out/kept"
used = set()  # the files that this bake has read or written


@functools.cache
def code(*names):
    """What some of the files beside this one do, and the packages under them. Comments may change freely."""
    def does(name):
        tree = ast.parse((Path(__file__).parent / f"{name}.py").read_bytes())
        for part in ast.walk(tree):
            if isinstance(part, (ast.Module, ast.ClassDef, ast.FunctionDef)) and ast.get_docstring(part) is not None:
                part.body = part.body[1:]
        return ast.dump(tree)
    return [*map(does, names),
            sys.version, np.__version__, scipy.__version__, zlib.ZLIB_RUNTIME_VERSION, sums()]


@functools.cache
def sums():
    """How this machine does its sums. Processors round differently, and what two of them make wouldn't fit together."""
    r, h = np.random.default_rng(5), hashlib.sha256()
    for kind in (np.float64, np.float32):
        a, b = r.uniform(1e-3, 40, 20000).astype(kind), r.uniform(-9, 9, 20000).astype(kind)
        for c in (np.exp(b), np.sin(b), np.cos(b), np.tanh(b), np.log(a), np.sqrt(a), np.arctan2(a, b), np.hypot(a, b),
                  a ** (1 / 3), a ** 1.15, a ** 1.25, a ** 2.6, a ** 3, np.interp(a, np.arange(40.0), np.sqrt(np.arange(40.0))), a @ b):
            h.update(c.tobytes())
    return h.hexdigest()


_work = _todo = None


def _do(k):
    return _work(_todo[k])


def spread(work, todo):
    """`[work(t) for t in todo]`, several at once. Forks, so neither has to be anything that can be sent."""
    global _work, _todo
    if len(todo) < 3 or mp.current_process().daemon:
        return [work(t) for t in todo]
    _work, _todo = work, todo
    with mp.get_context("fork").Pool(min(os.cpu_count(), len(todo))) as pool:
        return pool.map(_do, range(len(todo)), chunksize=1)


def grids(made):
    """Works out the grid of each range or plain that isn't kept yet."""
    paths = [KEPT / f"{m.key()}.npy" for m in made]
    used.update(paths)
    missing = sorted((-m.shape[0] * m.shape[1], k) for k, m in enumerate(made) if not paths[k].exists())

    def one(at):
        made[at[1]].build()
        KEPT.mkdir(parents=True, exist_ok=True)
        tmp = paths[at[1]].with_name(f"{paths[at[1]].stem}.{os.getpid()}.npy")
        np.save(tmp, made[at[1]].grid)
        tmp.replace(paths[at[1]])
    spread(one, missing)
    for m, path in zip(made, paths):
        m.grid = np.load(path)
        m.finish()
    return made
