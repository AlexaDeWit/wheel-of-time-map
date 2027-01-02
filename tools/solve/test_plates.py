import json
import pathlib
import sys
import unittest

import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / "bake")]
import isles as I  # noqa: E402
import plates as P  # noqa: E402

DIR = P.ROOT / "world/skeleton"


class Islands(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        geometry, cls.coasts, table, meta = P.read(DIR)
        cls.geometry, cls.globe = geometry["features"], P.Globe(table, meta)
        cls.told = json.loads((DIR / "isles.json").read_text())

    def test_they_contradict_nothing_in_the_books(self):
        self.assertEqual(P.faults(self.told["isles"], self.geometry, self.coasts, self.globe)[0], [])

    def test_a_stepping_stone_is_noticed(self):
        stone = {**self.told["isles"][0], "id": "stone", "pos": [-7000, 100], "fit": self.globe.fit(-7000, 100).ravel().tolist()}
        found = " ".join(P.faults([*self.told["isles"], stone], self.geometry, self.coasts, self.globe)[0])
        self.assertIn("stone lies", found)
        row = [{**stone, "id": f"stone-{x}", "pos": [x, -2600]} for x in range(-10500, -2500, 700)]
        self.assertIn("hop over", " ".join(P.faults([*self.told["isles"], *row], self.geometry, self.coasts, self.globe)[0]))
        big = {**self.told["isles"][0], "radius": 20}
        self.assertIn("too big", " ".join(P.faults([big], self.geometry, self.coasts, self.globe)[0]))

    def test_all_are_marked_as_invented_and_have_a_reason(self):
        self.assertEqual(self.told["basis"], "guess")
        for i in self.told["isles"]:
            self.assertIn(i["chain"], self.told["chains"])
            self.assertNotIn("name", i)

    def test_each_is_land_of_about_its_size_on_the_globe(self):
        for f in self.told["isles"]:
            isle = I.Isle(f)
            self.assertTrue(isle.rings, f["id"])
            self.assertLess((isle.height > 0).sum() * isle.cell ** 2, 4.5 * f["radius"] ** 2, f["id"])
            self.assertLessEqual(isle.height.max(), f["topFt"] + 1)
            at = np.vstack(isle.rings)
            wide = max(self.globe.miles(at[0], p) for p in at[::5])
            self.assertLess(wide, 3.2 * f["radius"] * f["long"] ** 0.5 + 1, f["id"])


class Heights(unittest.TestCase):
    def test_the_sea_round_an_island_is_deep_and_its_lagoon_shallow(self):
        from field import Field
        one = {"id": "t", "type": "atoll", "pos": [-5000, -2500], "radius": 4, "topFt": 10, "age": 0.5, "fit": [0.8, 0, 0, 0.9]}
        world = Field([{"id": "land", "kind": "land", "ring": [[0, 0], [400, 0], [400, 400], [0, 400]]}], isles=[one])
        x, y = np.meshgrid(np.arange(-5008, -4992, 0.1), np.arange(-2508, -2492, 0.1))
        h, _, _, s, _ = world.sample(x.ravel(), y.ravel(), 0.1)
        self.assertTrue(((h > 0) == (s > 0)).all())
        self.assertGreater((h > 0).sum() * 0.01 * 0.72, 0.5)
        self.assertLess(h.max(), 40)
        mid, off = world.sample(np.array([-5000.0, -4960.0]), np.array([-2500.0, -2500.0]), 0.1)[0]
        self.assertGreater(mid, -130)
        self.assertLess(off, -9000)


if __name__ == "__main__":
    unittest.main()
