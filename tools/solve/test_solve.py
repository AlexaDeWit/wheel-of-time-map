import json
import math
import pathlib
import sys
import unittest

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / "merge")]
from merge import merge  # noqa: E402
from solve import Model, output, solve  # noqa: E402

SRC = [{"book": "EotW"}]


def feat(i, kind="place", type="town", **k):
    return {"id": i, "name": i.title(), "kind": kind, "type": type, "src": SRC, "confidence": "high", "stated": True, **k}


def run(features, distances=(), **k):
    dist = [{"stated": True, "confidence": "high", "src": SRC, **d} for d in distances]
    doc, _ = merge({"t": {"features": features, "distances": dist}})
    m = Model(doc)
    P, err, lost, _ = solve(m, 3, **k)
    return output(m, P, err, lost, k.get("pin"), k.get("free_ids", ())), m


class Solve(unittest.TestCase):
    def test_direction_and_miles(self):
        o, _ = run([feat("tar-valon"), feat("a", rel=[{"to": "tar-valon", "how": "direction", "dir": "S", "miles": 100}])])
        x, y = o["features"]["a"]["pos"]
        self.assertAlmostEqual(math.hypot(x, y), 100, delta=6)
        self.assertLess(y, -80)
        self.assertEqual(o["features"]["tar-valon"]["pos"], [0, 0])

    def test_distance_dir_reads_from_first_to_second(self):
        o, _ = run([feat("tar-valon"), feat("b")], [{"from": "tar-valon", "to": "b", "miles": 200, "route": "straight", "dir": "E"}])
        self.assertGreater(o["features"]["b"]["pos"][0], 150)

    def test_units(self):
        o, _ = run([feat("tar-valon"), feat("b"), feat("c")],
                   [{"from": "tar-valon", "to": "b", "leagues": 50, "route": "straight", "dir": "E"},
                    {"from": "tar-valon", "to": "c", "miles": 1000, "unit": "statute-mile", "route": "straight", "dir": "W"}])
        self.assertAlmostEqual(math.hypot(*o["features"]["b"]["pos"]), 200, delta=12)
        self.assertAlmostEqual(math.hypot(*o["features"]["c"]["pos"]), 880, delta=50)

    def test_river_and_upstream(self):
        o, _ = run([feat("tar-valon"), feat("mid", pos=[0, -200], pos_err=5), feat("end", pos=[0, -400], pos_err=5),
                    feat("r", "line", "river", path=["tar-valon", "mid", "end"]),
                    feat("u", rel=[{"to": "r", "how": "on"}, {"to": "mid", "how": "upstream", "miles": 50}])])
        x, y = o["features"]["u"]["pos"]
        self.assertAlmostEqual(x, 0, delta=6)
        self.assertAlmostEqual(y, -150, delta=12)

    def test_outlier_is_set_aside(self):
        far = [{"to": "tar-valon", "how": "direction", "dir": "E", "miles": 100, "note": n, "src": [{"book": n}]} for n in "x"]
        o, _ = run([feat("tar-valon"), feat("b", pos=[100, 0], pos_err=5, rel=far)],
                   [{"from": "tar-valon", "to": "b", "miles": 900, "route": "straight", "confidence": "low", "stated": False}])
        self.assertLess(math.hypot(*o["features"]["b"]["pos"]), 140)

    def test_pinned_places_do_not_move(self):
        fs = [feat("tar-valon"), feat("a", pos=[100, 0], pos_err=10), feat("b", pos=[0, 100], pos_err=10)]
        first, _ = run(fs)
        fs[1]["pos"], fs[2]["pos"] = [300, 0], [0, 300]
        again, _ = run(fs, pin=first, free_ids={"b"})
        self.assertEqual(again["features"]["a"]["pos"], first["features"]["a"]["pos"])
        self.assertEqual(again["features"]["a"]["posErr"], first["features"]["a"]["posErr"])
        self.assertAlmostEqual(again["features"]["b"]["pos"][1], 300, delta=5)

    def test_wraps_round_the_world(self):
        o, _ = run([feat("tar-valon"), feat("w", pos=[-14000, 0], pos_err=400), feat("e", pos=[3000, 0], pos_err=10)],
                   [{"from": "w", "to": "e", "miles": 5000, "dir": "W", "route": "straight"}])
        self.assertAlmostEqual(o["features"]["w"]["pos"][0], 3000 - 24901 * .88 + 5000, delta=300)


class Merge(unittest.TestCase):
    def test_best_supported_wins_and_nothing_is_lost(self):
        a = feat("x", status="ruined", confidence="low", stated=False, rel=[{"to": "y", "how": "near"}])
        b = feat("x", status="inhabited", rel=[{"to": "y", "how": "near"}, {"to": "z-town", "how": "on"}])
        doc, rep = merge({"a": {"features": [a, feat("z")]}, "b": {"features": [b, feat("y")]}}, {"z-town": "z"})
        x = next(f for f in doc["features"] if f["id"] == "x")
        self.assertEqual(x["status"], "inhabited")
        self.assertEqual(x["alternatives"]["status"], [{"file": "a", "value": "ruined"}])
        self.assertEqual([r["to"] for r in x["rel"]], ["y", "z"])
        self.assertEqual(rep["unresolved"], [])

    def test_undefined_ids_are_reported(self):
        _, rep = merge({"a": {"features": [feat("x", rel=[{"to": "emonds-feild", "how": "near"}]), feat("emonds-field")]}})
        self.assertEqual(rep["unresolved"][0]["maybe"], ["emonds-field"])


if __name__ == "__main__":
    unittest.main()
