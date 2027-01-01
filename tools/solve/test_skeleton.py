import json
import math
import pathlib
import sys
import unittest

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import design as D  # noqa: E402
from skeleton import ROOT, Skeleton, crosses, inside, to_path  # noqa: E402, to_path

DIR = ROOT / "world/skeleton"


class World(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        load = lambda n: json.loads((DIR / n).read_text())
        cls.s = Skeleton(load("merged.json"), load("places.solved.json"), load("spread.json"))
        cls.load = staticmethod(load)

    def test_nothing_is_out_of_place(self):
        """Places on land, rivers reaching the sea or their parent, roads dry, areas in one piece."""
        self.assertEqual(self.s.check(), [])

    def test_nations_are_named_by_their_capitals(self):
        for r in self.s.regions:
            if r["type"] == "nation":
                self.assertIn(r["id"], D.CAPITAL)
                self.assertTrue(inside(r["labelAt"], r["rings"][0]), r["id"])
                self.assertLess(math.dist(r["labelAt"], self.s.pos[D.CAPITAL[r["id"]]]), 160, r["id"])
        for r in self.s.regions:
            if r["id"] == "altara":  # its queen is obeyed about 100 miles out
                self.assertLess(math.dist(r["labelAt"], self.s.pos["ebou-dar"]), 135)

    def test_committed_files_are_current(self):
        for name, now in (("places.json", self.s.places), ("lines.json", self.s.lines), ("regions.json", self.s.regions)):
            self.assertEqual(self.load(name), json.loads(json.dumps(now)), name)
        self.assertEqual(self.load("geometry.json")["features"], json.loads(json.dumps(self.s.geometry)))

    def test_every_research_feature_is_accounted_for(self):
        drawn = {x["id"] for part in (self.s.places, self.s.lines, self.s.regions, self.s.geometry) for x in part}
        missing = [i for i in self.s.f if i not in drawn and i not in D.LEFT_OUT and i not in D.UNKNOWN_RIVERS]
        self.assertEqual(missing, [])

    def test_guessed_spots_say_so(self):
        for p in self.s.places:
            if p["id"] in self.s.guess:
                self.assertEqual([p["fills"][0][k] for k in ("what", "basis")], ["Its exact spot", "guess"])  # before all else that is made up there
                self.assertGreater(p["posErr"], 10)
            if p["posErr"] >= 100:
                self.assertTrue(p["fills"], p["id"])
            self.assertTrue(all(isinstance(s["book"], str) for s in p["src"]), p["id"])

    def test_known_facts(self):
        at = {p["id"]: p["pos"] for p in self.s.places}
        self.assertEqual(at["white-tower"], [0, 0])
        self.assertGreater(at["tear-city"][0], self.s.river["river-erinin"][-3][0])       # east bank
        self.assertLess(at["ebou-dar"][0], self.s.river["river-eldar"][-2][0])             # west bank

        def bank(i, r):
            """Above 0 on the left bank, below 0 on the right."""
            p, path = at[i], [q[:2] for q in self.s.river[r]]
            a, b = min(zip(path, path[1:]), key=lambda e: to_path(p, e))
            return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
        self.assertLess(bank("shadar-logoth", "river-arinelle"), 0)     # west bank, the Baerlon side
        self.assertGreater(bank("whitebridge", "river-arinelle"), 0)    # east bank
        self.assertGreater(bank("salidar", "river-eldar"), 0)           # east bank
        self.assertGreater(bank("field-of-merrilor", "river-mora"), 0)     # left bank: the Shienaran side
        self.assertLess(at["dragonmount"][0], 0)
        self.assertGreater(at["tear-city"][1], at["mayene"][1])

    def test_a_place_on_the_wrong_side_is_caught(self):
        self.assertEqual(list(self.s.wrong_way()), [])
        for i, p, to in (("dorlan", [-9.5, -7], "tar-valon"), ("tower-of-ghenjei", [-950, -530], "river-arinelle")):
            old, self.s.pos[i] = self.s.pos[i], p
            self.assertIn((i, to), [(a, c) for a, _, c in self.s.wrong_way()])
            self.s.pos[i] = old


class Shapes(unittest.TestCase):
    def test_inside_and_crosses(self):
        sq = [[0, 0], [2, 0], [2, 2], [0, 2]]
        self.assertTrue(inside((1, 1), sq))
        self.assertFalse(inside((3, 1), sq))
        self.assertEqual(crosses([[0, 0], [2, 2]], [[0, 2], [2, 0]]), 1)


if __name__ == "__main__":
    unittest.main()
