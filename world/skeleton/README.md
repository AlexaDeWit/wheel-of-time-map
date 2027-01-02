# World skeleton

Where everything sits, and the level 0 shape of the land. Rebuild it in this order:

```
python3 tools/merge/merge.py        # research/*.json -> merged.json, merge-report.md
python3 tools/solve/solve.py        # -> places.solved.json, solve-report.md (about a minute)
python3 tools/solve/skeleton.py     # -> geometry, places, lines, regions, meta
python3 tools/solve/coasts.py       # -> coasts.json: the coasts in detail (about three minutes)
python3 tools/globe/layout.py       # -> globe.json, globe-report.md: the same world on a sphere
python3 tools/solve/plates.py       # -> isles.json: small islands of the open sea (seconds)
```

To move only some places after new research, keep the rest where they are:

```
python3 tools/solve/solve.py --pin world/skeleton/places.solved.json --free baerlon,whitebridge
```

| Edit this | For |
|---|---|
| `research/*.json` | facts and their sources |
| `tools/merge/corrections.json`, `aliases.json` | clashes between research files, each with a reason |
| `tools/solve/speeds.json` | how many miles a day of travel is |
| `tools/solve/banks.json` | which bank of its river a town stands on, and where the books say so. The checks hold both this skeleton and the baked world to it |
| `tools/solve/shapes.json` | stand-ins for seas and for countries with no outline |
| `tools/solve/plates.py` | the plates under the sea and the chains of small invented islands |
| `tools/solve/design.py` | hand-drawn coasts, ranges, rivers, ground cover, hand moves with reasons, and invented details (`FILLS`) |

- `x` runs from -16,950 to 4,950, so that no continent is cut by the seam.
- `geometry.json` holds coarse points. The bake smooths and roughens them, and takes coasts from `coasts.json`. See "Coasts" in `docs/WORLD.md`.
- A place's `posErr` is in miles. A `fills` entry with basis `guess` means a person or the tool chose the spot, not the text.
- Areas are tried in order. The last, `open-seas-ice`, takes whatever no other area holds.
- Heights in `lines.json` are 0. The bake fills them in.
- `meta.json` lists names left off the map in `leftOut`, and rivers with no known course in `unknownCourse`.
