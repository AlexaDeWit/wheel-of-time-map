"""A small invented world in the input format of docs/WORLD.md, for the tests. Nothing in it is from the books.

    python3 tools/bake/example.py <folder>
"""
import json
import sys
from pathlib import Path

SRC = [{"book": "none", "note": "invented for testing"}]


def place(i, kind, x, y, **more):
    return {"id": i, "name": i.title(), "aliases": [], "type": kind, "region": None, "pos": [x, y], "posErr": 5,
            "area": "ex-main", "importance": 3, "status": "inhabited", "culture": "generic", "look": "", "terrain": "",
            "confidence": "high", "stated": True, "src": SRC, "fills": [], **more}


def files():
    geometry = [
        {"id": "ex-land", "kind": "land", "ring": [[-700, -500], [-300, -640], [250, -560], [640, -300], [720, 200], [380, 560], [-150, 620], [-620, 350]]},
        {"id": "ex-east", "kind": "land", "ring": [[600, -300], [1100, -260], [1150, 180], [650, 200]]},
        {"id": "ex-bay", "kind": "land", "hole": True, "ring": [[-60, -700], [60, -700], [70, -420], [-40, -400]]},
        {"id": "ex-isle", "kind": "land", "ring": [[10900, 300], [11020, 320], [11000, 430], [10880, 420]]},
        {"id": "ex-wood", "kind": "ground", "biome": "Forest", "trees": 0.9, "ring": [[-500, -200], [-250, -250], [-220, -20], [-480, 40]]},
        {"id": "ex-sand", "kind": "ground", "biome": "Desert", "edgeMiles": 25, "ring": [[750, -200], [1050, -200], [1050, 120], [760, 120]]},
        {"id": "ex-mire", "kind": "ground", "biome": "Swamp", "ring": [[150, -480], [260, -500], [280, -400], [170, -380]]},
        {"id": "ex-top", "kind": "upland", "elevFt": 3500, "edgeMiles": 80, "ring": [[-350, 200], [100, 200], [100, 480], [-350, 480]]},
        {"id": "ex-spine", "kind": "range", "type": "mountains", "path": [[540, 480, 14000, 55], [560, 150, 22000, 75], [600, -180, 16000, 55]]},
        {"id": "ex-downs", "kind": "range", "type": "hills", "path": [[-420, 220, 2200, 45], [-200, 120, 2600, 55]]},
        {"id": "ex-peak", "kind": "peak", "pos": [-40, -20], "elevFt": 26000, "radiusMiles": 12, "crater": True},
        {"id": "ex-gap", "kind": "pass", "pos": [560, 60], "elevFt": 5000},
        {"id": "ex-lake", "kind": "lake", "ring": [[150, 100], [190, 90], [200, 130], [160, 145]]},
        {"id": "ex-river", "kind": "river", "path": [[500, 300, 0.05], [330, 210, 0.1], [175, 115, 0.2], [60, -80, 0.4], [40, -300, 0.8], [20, -440, 1.5]]},
        {"id": "ex-brook", "kind": "river", "into": "ex-river", "path": [[-280, 160, 0.03], [-120, 0, 0.1], [50, -150, 0.2]]},
        {"id": "ex-scarp", "kind": "cliff", "dropFt": 1500, "path": [[-600, -300], [-500, -420], [-380, -480]]},
    ]
    places = [place("ex-town", "city", 60, -80, importance=1), place("ex-port", "town", 640, -300), place("ex-hill", "village", -300, 170),
              place("ex-rock", "island", -1100, -100), place("ex-far", "town", 900, 0, stated=False, confidence="low", posErr=80)]
    lines = [{"id": "ex-road", "name": "Road", "type": "road", "importance": 2, "confidence": "high",
              "points": [[60, -80, 0, .01], [300, -160, 0, .01], [640, -300, 0, .01]]}]
    regions = [{"id": "ex-nation", "name": "Nation", "type": "nation", "importance": 2, "rings": [[[-600, -400], [500, -400], [500, 400], [-600, 400]]],
                "labelAt": [0, 0], "labelAngleDeg": 0, "look": "", "confidence": "high", "src": SRC}]
    area = {"id": "ex-main", "name": "Main", "ring": [[-1200, -800], [1300, -800], [1300, 800], [-1200, 800]], "level": 0, "maxZoom": 4,
            "improved": [{"release": 1, "note": "First shape."}]}
    spot = {"placeId": "ex-hill", "area": "ex-main", "radiusMiles": 6, "level": 3, "maxZoom": 8, "improved": [{"release": 1, "note": "A mound."}]}
    return {
        "skeleton/geometry.json": {"format": 1, "features": geometry}, "skeleton/places.json": places, "skeleton/lines.json": lines,
        "skeleton/regions.json": regions, "skeleton/meta.json": {"equatorY": -3040, "yMin": -8515, "yMax": 2435, "release": 1},
        "areas/ex-main/area.json": area, "areas/ex-main/spots/ex-hill/spot.json": spot,
        "areas/ex-main/spots/ex-hill/geometry.json": {"format": 1, "features": [{"id": "ex-mound", "kind": "peak", "pos": [-299, 171], "elevFt": 5000, "radiusMiles": 2}]},
    }


def write(folder):
    for name, data in files().items():
        path = Path(folder) / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(data))


if __name__ == "__main__":
    write(sys.argv[1])
