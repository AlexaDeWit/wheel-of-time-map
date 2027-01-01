"""Towns stand on the bank the books put them on: in the skeleton here, and in the baked world in world.py."""
import json
import unittest

from world import BANKS, check_banks

SKELETON = BANKS.parents[2] / "world" / "skeleton"


class Banks(unittest.TestCase):
    def test_every_town_is_on_its_bank(self):
        shapes = [f for group in json.loads((SKELETON / "geometry.json").read_text()).values() if isinstance(group, list) for f in group if isinstance(f, dict)]
        world = {"places": json.loads((SKELETON / "places.json").read_text()),
                 "lines": [{"id": f["id"], "points": [[x, y, 0, w] for x, y, w in f["path"]]} for f in shapes if f.get("kind") == "river"]}
        known = {f["id"] for k in world for f in world[k]}
        self.assertEqual([b for b in json.loads(BANKS.read_text()) if not {b["place"], b["river"]} <= known], [])
        found = []
        check_banks(world, found.append)
        self.assertEqual(found, [])

    def test_the_wrong_bank_is_caught(self):
        river = {"id": "r", "points": [[0, 10, 0, 1], [0, 0, 0, 1], [0, -10, 0, 1]]}  # runs south, so east is left
        for x, bank, want in ((2, "left", 0), (2, "right", 1), (-2, "right", 0), (.2, "left", 1)):
            found = []
            check_banks({"places": [{"id": "p", "pos": [x, 0]}], "lines": [river]}, found.append,
                        [{"place": "p", "river": "r", "bank": bank, "says": "", "src": ""}])
            self.assertEqual(len(found), want, (x, bank))

    def test_outside_a_sharp_bend(self):
        # It turns back to the left, so beyond the corner is the right bank, though the first reach alone says left.
        river = {"id": "r", "points": [[0, 0, 0, .1], [10, 0, 0, .1], [0, 1, 0, .1]]}
        for bank, want in (("right", 0), ("left", 1)):
            found = []
            check_banks({"places": [{"id": "p", "pos": [11, 3]}], "lines": [river]}, found.append,
                        [{"place": "p", "river": "r", "bank": bank, "says": "", "src": ""}])
            self.assertEqual(len(found), want, bank)


if __name__ == "__main__":
    unittest.main()
