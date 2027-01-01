import json
import pathlib
import sys
import unittest

import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import coasts as C  # noqa: E402
import design as D  # noqa: E402

DIR = C.ROOT / "world/skeleton"


class Tracing(unittest.TestCase):
    def test_a_field_comes_back_as_rings_with_land_on_the_left(self):
        y, x = np.mgrid[0:60, 0:80]
        two = np.maximum(12 - np.hypot(x - 20, y - 20), 9 - np.hypot(x - 55, y - 40))
        rings = sorted(C.segments(two, 100, 200, 2.0), key=C.area)
        self.assertEqual(len(rings), 2)
        for r, (cx, cy, radius) in zip(rings, ((210, 280, 18), (140, 240, 24))):
            self.assertLess(np.abs(np.hypot(r[:, 0] - cx, r[:, 1] - cy) - radius).max(), 0.3)
            self.assertAlmostEqual(C.area(r) / (np.pi * radius ** 2), 1, delta=0.02)

    def test_water_inside_runs_the_other_way_and_corners_join(self):
        land = np.full((9, 9), 1.0)
        land[4, 4] = -1
        self.assertEqual([C.area(r) > 0 for r in sorted(C.segments(land, 0, 0, 1), key=C.area)], [False, True])
        corner = np.full((6, 6), -1.0)
        corner[2, 2] = corner[3, 3] = 1
        self.assertEqual(len(C.segments(corner, 0, 0, 1)), 1)


class World(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        load = lambda n: json.loads((DIR / n).read_text())
        cls.geometry, cls.places, cls.lines = load("geometry.json")["features"], load("places.json"), load("lines.json")
        cls.coasts = load("coasts.json")

    def test_drawn_from_the_skeleton_as_it_is_now(self):
        self.assertEqual(self.coasts["from"], C.coast_tag(self.geometry, self.places, self.lines), "run tools/solve/coasts.py")

    def test_ports_roads_and_rivers_still_fit(self):
        self.assertEqual(C.faults(self.coasts["rings"], self.places, self.lines, self.geometry), [])

    def test_the_broad_shape_is_the_drawn_one(self):
        """Far enough from the drawn line, land is still land and sea still sea."""
        drawn = {f["id"]: np.array(f["ring"] + f["ring"][:1], float) for f in self.geometry if f["kind"] == "land" and "ice-cap" not in f["id"]}
        fine = [np.array(r + r[:1], float) for rs in self.coasts["rings"].values() for r in rs]
        x, y = (v.ravel().astype(float) for v in np.meshgrid(np.arange(-16900, 4900, 100), np.arange(-7300, 1500, 100)))
        was, now, away = np.zeros(len(x), bool), np.zeros(len(x), bool), np.full(len(x), np.inf)
        for r in drawn.values():
            was |= C.curves.in_ring(r, x, y)
            away = np.minimum(away, C.cKDTree(C.spaced(r, 10)).query(np.column_stack([x, y]))[0])
        for r in fine:
            now |= C.curves.in_ring(r, x, y)
        wrong = (was != now) & (away > C.BAND)
        self.assertEqual([(a, b) for a, b in zip(x[wrong], y[wrong])], [])
        self.assertAlmostEqual(now.sum() / was.sum(), 1, delta=0.02)

    def test_open_sea_lies_before_the_southern_ice(self):
        """Wide sea south of Seanchan, and ice within 500 miles of the Land of the Madmen, as the guide has them."""
        ice = next(np.array(f["ring"], float) for f in self.geometry if f["id"] == "southern-ice-cap")
        edge = C.cKDTree(C.spaced(ice[ice[:, 1] > -8500], 10))
        gap = {i: min(edge.query(np.array(r, float))[0].min() for r in self.coasts["rings"][i]) for i in ("seanchan-south", "seanchan-southwestern-island", "maram-kashor", "land-of-the-madmen") if i in self.coasts["rings"]}
        self.assertGreater(min(d for i, d in gap.items() if i != "land-of-the-madmen"), 700, gap)
        self.assertTrue(200 < gap["land-of-the-madmen"] <= 500, gap)

    def test_worlds_end_has_no_harbour(self):
        """Sea that a circle 24 miles across can't reach is a bay. None along the cliffs is large."""
        x, y = np.meshgrid(np.arange(-1450, -1050, 2.0), np.arange(270, 1000, 2.0))
        land = np.zeros(x.size, bool)
        for rs in self.coasts["rings"].values():
            for r in rs:
                land |= C.curves.in_ring(np.array(r + r[:1], float), x.ravel(), y.ravel())
        land = np.pad(land.reshape(x.shape), 12, mode="edge")
        disc = np.hypot(*np.mgrid[-6:7, -6:7]) <= 6
        names, n = C.ndimage.label(C.ndimage.binary_closing(land, disc) & ~land)
        self.assertLess(C.ndimage.sum_labels(names > 0, names, np.arange(1, n + 1)).max() * 4, 110)

    def test_lands_drawn_apart_stay_apart(self):
        islands = {f["id"] for f in self.geometry if f["kind"] == "land" and f["id"] in D.ISLANDS}
        self.assertEqual([i for i in islands if not self.coasts["rings"][i]], [])
        biggest = max(self.coasts["rings"], key=lambda i: max([C.area(np.array(r)) for r in self.coasts["rings"][i]], default=0))
        self.assertIn(biggest, ("westlands", "seanchan-south"))

    def test_kinds_say_where_they_come_from(self):
        for i, (kind, line, near, basis, why) in D.COASTS.items():
            self.assertIn(kind, C.KINDS, i)
            self.assertIn(basis, ("book", "inferred", "guess"), i)
            self.assertTrue(why and near > 0, i)


if __name__ == "__main__":
    unittest.main()
