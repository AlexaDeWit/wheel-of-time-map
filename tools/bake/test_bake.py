import io
import json
import re
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / "check")]

import bake
import curves
import example
import kept
import mouths
import plains
import tiles
import world as check
from field import Biome, Field
from near import name_of, part_of
from noise import LAP, X_MIN, noise, smooth
from ranges import Range


class Pieces(unittest.TestCase):
    def test_a_tile_comes_back_from_its_file_as_it_was(self):
        rows, cols = np.mgrid[:9, :14]
        px = np.stack([rows * 31, cols * 19, rows * cols * 7, 255 - rows * cols], -1).astype(np.uint8)
        px[4] = np.random.default_rng(1).integers(0, 256, px[4].shape)
        self.assertTrue((np.array(Image.open(io.BytesIO(tiles.encode(px)))) == px).all())

    def test_biomes_match_the_contract(self):
        ts = (HERE.parent.parent / "src/contracts.ts").read_text()
        names = re.findall(r"\w+", re.search(r"enum Biome \{(.*?)\}", ts, re.S)[1])
        self.assertEqual(names, [b.name for b in Biome])

    def test_noise_repeats_after_a_lap(self):
        y = np.linspace(-500, 500, 50)
        a, b = (noise(np.full(50, x), y, 37, 3) for x in (X_MIN, X_MIN + LAP))
        np.testing.assert_allclose(a, b, atol=1e-5)

    def test_inside_ring_agrees_for_grids_and_scattered_points(self):
        ring = curves.natural([[0, 0], [100, 10], [120, 90], [40, 60], [-20, 110]], True, 0.3, 3)
        x, y = (a.ravel() for a in np.meshgrid(np.arange(-40, 140, 5.0), np.arange(-20, 130, 5.0)))
        one = np.concatenate([curves.in_ring(ring, x[i:i + 1], y[i:i + 1]) for i in range(len(x))])
        np.testing.assert_array_equal(curves.in_ring(ring, x, y), one)

    def test_an_ice_cap_meets_itself_at_the_seam(self):
        cap = curves.natural([[X_MIN, 1500], [0, 1450], [X_MIN + LAP, 1500], [X_MIN + LAP, 2435], [X_MIN, 2435]], True, 0.28, 11)
        y = np.linspace(1300, 1700, 400)
        west, east = (curves.in_ring(cap, np.full(400, x), y) for x in (X_MIN, X_MIN + LAP))
        np.testing.assert_array_equal(west, east)


    def test_an_ice_cap_is_ice_to_its_shore(self):
        ring = [[X_MIN, 1500], [-9000, 1400], [0, 1550], [X_MIN + LAP, 1500], [X_MIN + LAP, 2435], [X_MIN, 2435]]
        world = Field([{"id": "cap", "kind": "land", "ring": ring}, {"id": "cap", "kind": "ground", "biome": "Ice", "ring": ring, "edgeMiles": 30}])
        x, y = (a.ravel() for a in np.meshgrid(np.arange(X_MIN, X_MIN + LAP, 60.0), np.arange(1200, 1700, 20.0)))
        ice = np.zeros(len(x))
        for _, _, at, share, _ in world.ground_weights(x, y, 8):
            ice[at] = share
        shore = world.shore_miles(x, y, 8)
        self.assertEqual(((shore > 0) & (ice < 0.5)).sum(), 0)
        self.assertEqual(((shore < -150) & (ice > 0.5)).sum(), 0)

    def test_a_river_opens_into_the_sea_and_leaves_no_strip_of_land_between(self):
        coast = lambda x, y: -y - 0.9 * smooth((x + 12) / 10)  # a shore that comes ever closer to the river, which runs beside it at first
        river = np.array([[-60.0, 14, 0.8], [-20, 3, 1], [-8, 1.3, 1], [10, 1.3, 1]]) * [1, -1, 1]
        shore = lambda p: np.where(p[:, 0] > 4, -1.0, coast(p[:, 0], p[:, 1]))
        m = mouths.find(river, shore, [])
        self.assertTrue(3 < m.at[0] < 6, m.at)
        self.assertGreater(m.line[-1, 0], m.at[0] + 2)  # it runs on into the sea, where the map lets it fade
        self.assertLess(m.level, m.coast - 2)
        y = np.linspace(-1.3, 0, 30)  # from the river to the sea beside it
        before, after = coast(np.full(30, 2.0), y), mouths.wash([m], np.full(30, 2.0), y, 0.1, coast(np.full(30, 2.0), y))
        self.assertGreater(before.max(), 0)
        self.assertLessEqual(after.max(), 0)
        far = np.array([-50.0, -40, -30]), np.array([-20.0, -20, -20])
        np.testing.assert_allclose(mouths.wash([m], *far, 0.1, coast(*far)), coast(*far))
        self.assertIsNone(mouths.find(river, lambda p: np.ones(len(p)), []))  # one that ends on land or in a lake
        town = mouths.find(river, shore, [[2.0, -4, 2]])  # and a town beside it keeps its ground
        x, y = 2 + 1.9 * np.cos(np.arange(20)), -4 + 1.9 * np.sin(np.arange(20))
        self.assertGreater(mouths.wash([town], x, y, 0.1, np.full(20, 9.0)).min(), 0)

    def test_great_cities_stand_where_the_map_puts_them(self):  # site.test.ts has the other half
        for case in json.loads((Path(__file__).parent / "stands.json").read_text()):
            world = SimpleNamespace(places=[{"id": "city", "pos": [5, 7]}], shore_miles=lambda x, y, step: np.ones(len(x)),
                                    river_lines={i: np.array(r) + [5, 7, 0] for i, r in enumerate(case["rivers"])})
            x, y, r, fields = Field._place_cities(world, {"city": {"radiusFt": case["radiusFt"], "open": True}, "elsewhere": {"radiusFt": 9}})["city"]
            self.assertLess(np.hypot(x - 5 - case["moved"][0], y - 7 - case["moved"][1]), 0.01, case["what"])
            self.assertEqual((r, fields), (case["radiusFt"] / 6000, True))


class Baked(unittest.TestCase):
    """The invented example world, baked and then broken in ways that the checker must notice."""

    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.root, cls.out = Path(cls.tmp.name) / "in", Path(cls.tmp.name) / "out"
        cls.kept, kept.KEPT = kept.KEPT, Path(cls.tmp.name) / "kept"
        example.write(cls.root)
        bake.main(["--world", str(cls.root), "--out", str(cls.out), "--max-zoom", "2"])
        cls.base, cls.world = bake.build_field(bake.load_world(cls.root))
        cls.data = json.loads((cls.out / "world.json").read_text())

    @classmethod
    def tearDownClass(cls):
        kept.KEPT = cls.kept
        cls.tmp.cleanup()

    def height(self, x, y, step=0.1):
        return float(self.world.sample(np.array([float(x)]), np.array([float(y)]), step)[0][0])

    def test_passes_its_own_checks(self):
        self.assertEqual(check.check(self.out)[0], [])

    def test_a_point_has_one_height_whoever_asks(self):
        # Alone, and among thousands of others: nothing may depend on what else is in the tile.
        x, y = np.random.default_rng(1).uniform(-700, 1100, 4000), np.random.default_rng(2).uniform(-600, 600, 4000)
        for step in (0.5, 4.0):
            many = self.world.sample(x, y, step)
            for k in range(0, 4000, 80):
                one = self.world.sample(x[k:k + 1], y[k:k + 1], step)
                for a, b in zip(many, one):
                    self.assertAlmostEqual(float(a[k]), float(b[0]), places=2)

    def test_rivers_fall_and_the_ground_holds_them(self):
        for line in self.base.river_lines.values():
            self.assertTrue((np.diff(line[:, 3]) <= 0).all())
        brook, river = self.base.river_lines["ex-brook"], self.base.river_lines["ex-river"]
        gap = np.hypot(*(river[:, :2] - brook[-1, :2]).T)
        self.assertLess(gap.min(), 0.1)
        self.assertAlmostEqual(river[gap.argmin(), 3], brook[-1, 3], delta=1)
        for x, y, _, bed in river[50:-20:40]:
            self.assertLess(abs(self.height(x, y) - bed), 40)

    def test_peak_pass_and_places(self):
        self.assertAlmostEqual(self.height(-40, -20), 26000, delta=3000)
        self.assertLess(self.height(560, 60), 7000)
        for p in self.data["places"]:
            self.assertGreater(p["elevFt"], 0, p["id"])

    def test_a_range_is_no_wall(self):
        # Summit height and the line of the crest must both vary along the range, and streams must reach into it.
        y = np.arange(-150, 450, 3.0)
        x = np.arange(440, 690, 3.0)
        h = np.array([self.world.sample(x, np.full(len(x), v), 1.0)[0] for v in y])
        top, crest = h.max(1), x[h.argmax(1)]
        self.assertGreater(top.std() / top.mean(), 0.1)
        self.assertGreater(crest.std(), 5)
        self.assertGreater(top.max(), 14000)
        self.assertLess(np.median(h[:, 35:50]), 0.6 * np.median(top))

    def test_homes_in_the_mountains_lie_in_valleys(self):
        path = np.array([[x, 0, 15000, 50] for x in range(0, 301, 15)], float)  # as dense as a smoothed one
        wild = Range(path, False, 5, [], [])
        wild.build()
        r, c = np.unravel_index(wild.grid.argmax(), wild.shape)
        settled = Range(path, False, 5, [], [], [[wild.x0 + c * wild.cell, wild.y0 + r * wild.cell]])
        settled.build()
        self.assertLess(settled.grid[r, c], 0.6 * wild.grid[r, c])

    def test_side_ranges_leave_on_the_side_asked_and_stay_off_what_is_kept_clear(self):
        path = np.array([[x, 0, 15000, 50] for x in range(0, 1201, 15)], float)
        bare = Range(path, False, 5, [], [])
        self.assertEqual(len(bare.belts), 1)
        r = Range(path, False, 5, [], [], (), (1, 0))
        self.assertGreater(len(r.belts), 6)
        for arm in r.belts[1:]:
            self.assertGreater(arm[:, 1].mean(), 0)  # left of a path that runs east
            self.assertLess(arm[:, 2].max(), 15000)
        again = Range(path, False, 5, [], [], (), (1, 0))
        self.assertEqual(r.key(), again.key())
        asked = []
        kept = Range(path, False, 5, [], [], (), (1, 1), lambda x, y, miles: asked.append(1) or bool((x > 600).all()))
        self.assertGreater(len(kept.belts), 2)
        for arm in kept.belts[1:]:
            x, _ = kept._unbend(arm[:, 0], arm[:, 1])
            self.assertGreater(x[np.abs(arm[:, 1]) > 36].min(initial=1e9), 600)  # nearer the crest it is in the range itself
            bx, by = kept._bend(*kept._unbend(arm[:, 0], arm[:, 1]))
            self.assertLess(np.hypot(bx - arm[:, 0], by - arm[:, 1]).max(), 3)

    def test_low_country_drains_and_is_as_hilly_as_told(self):
        box = (0, 0, 400, 300)

        def relief(x, y, step):  # flat in the west, hills in the east, sea beyond
            land = (x > 0) & (x < 400) & (y > 0) & (y < 300)
            return np.where(land, np.where(x < 200, 30.0, 300.0), 0)
        plain = plains.Plain(box, relief, [np.array([[200.0, 290], [200, 0]])], 5)
        plains.build_all([plain])
        x, y = (a.ravel() for a in np.meshgrid(np.arange(0, 400, 2.0), np.arange(0, 300, 2.0)))
        idx, h, share = plain.read(x, y, 2.0)
        self.assertLess(h.max(), 2.1 * 300)
        self.assertLess(share[np.minimum(x[idx], y[idx]) < 2].max(), 0.1)  # no step where a grid ends
        west, east = (h[(x[idx] > a) & (x[idx] < a + 120) & (y[idx] > 60) & (y[idx] < 240)] for a in (40, 240))
        self.assertLess(west.std() * 4, east.std())
        self.assertGreater(np.ptp(east), 200)
        self.assertLess(np.median(h[np.abs(x[idx] - 200) < 3]), 0.4 * np.median(east))  # the river lies low
        at = plain.grid  # hollows with no way out are rare
        around = ndimage.minimum_filter(at, footprint=[[1, 1, 1], [1, 0, 1], [1, 1, 1]])
        self.assertLess(((at < around) & (at > 20)).mean(), 0.01)

    def test_a_cape_that_moves_a_little_leaves_the_hills_of_its_continent_alone(self):
        ring = np.array([[-2083.2, 0.0], [900, -1400], [910, 1300]])
        self.assertEqual(plains.boxes([ring]), plains.boxes([ring + [[0.6, 0], [0, 0], [0, 0]]]))

    def test_a_small_wood_stands_among_the_fields_of_a_village(self):
        land = {Biome.Farmland, Biome.City}
        px, py = next(p["pos"] for p in self.base.places if p["type"] in ("city", "town", "village") and p.get("status", "inhabited") == "inhabited"
                      and self.base.sample(np.array([p["pos"][0] + 3.0]), np.array([p["pos"][1]]), 0.5)[1][0] in land)
        ring = np.array([[px + 2, py - 1], [px + 4, py - 1], [px + 4, py + 1], [px + 2, py + 1]])
        for edge, want in ((1.0, Biome.Forest), (3.0, Biome.Farmland)):
            with mock.patch.object(self.base, "ground", [*self.base.ground, (Biome.Forest, 0.8, edge, curves.Rings([ring], 9), 5, None)]):
                self.assertEqual(self.base.sample(np.array([px + 3.0]), np.array([py]), 0.5)[1][0], want)

    def test_a_spot_changes_nothing_beyond_its_radius(self):
        a = np.linspace(0, 2 * np.pi, 60)
        for r, same in ((6.01, True), (1.0, False)):
            x, y = -300 + r * np.cos(a), 170 + r * np.sin(a)
            gap = np.abs(self.world.sample(x, y, 0.1)[0] - self.base.sample(x, y, 0.1)[0]).max()
            (self.assertEqual if same else self.assertGreater)(gap, 0)

    def test_a_tile_drawn_from_its_part_of_the_world_is_the_same_as_from_the_whole(self):
        seen = set()
        for tile in [(0, 0, 0), (0, -2, 0), (1, -1, -1), (2, 0, 0), (2, -1, 0), (3, 0, -1), (4, 1, 0), (5, -2, 0), (5, 2, 1), (6, -3, 1), (8, -10, 5)]:
            part = part_of(self.world, *tiles.tile_axes(*tile))
            for a, b in zip(tiles.render(self.world, *tile), tiles.render(part, *tile)):
                self.assertTrue((a == b).all(), tile)
            seen |= {k for f in (part.base, *(f for *_, f in part.spots)) for k, v in vars(f).items() if v or isinstance(v, (int, float))} | ({"spot"} if part.spots else set())
        self.assertEqual({"ranges", "plains", "mouths", "peaks", "cliffs", "pads", "passes", "lakes", "rivers", "ground", "uplands", "sourced", "places", "spot", "holes"} - seen, set())

    def test_of_two_points_as_near_the_same_one_is_taken_whatever_lies_beyond(self):
        ring, by = [[3, 4], [0, 5], [-4, 3], [5, 0], [0, -5], [-3, -4], [9, 9]], np.array([[0.0, 0.0], [4, 4.5]])
        for points in (ring, ring[::-1], ring[2:5] + ring[:2], ring[2:4]):
            d, v = curves.nearest(cKDTree(points), by, 9)
            self.assertEqual((d[0], points[v[0]]), (5, [-4, 3]))

    def test_only_tiles_that_see_a_change_get_another_name(self):
        where = [(4, -2, 0), (4, -1, -1), (4, 1, 0)]
        names = lambda world: [name_of(part_of(world, *tiles.tile_axes(*t))) for t in where]

        def after(change):
            w = bake.load_world(self.root)
            change({f["id"]: f for f in w["features"]}, {p["id"]: p for p in w["places"]})
            return [a != b for a, b in zip(now, names(bake.build_field(w)[1]))]
        now = names(self.world)
        self.assertEqual(after(lambda f, p: p["ex-town"].update(name="Elsewhere", look="Tall", importance=5)), [False] * 3)
        self.assertEqual(after(lambda f, p: p["ex-far"].update(status="ruined")), [False, False, True])
        self.assertTrue(after(lambda f, p: f["ex-peak"].update(elevFt=20000))[1])
        self.assertEqual(after(lambda f, p: f["ex-sand"].update(trees=0.5)), [False, False, True])

    def test_a_second_bake_keeps_the_tiles_and_finds_out_a_bad_one(self):
        bake_again = lambda: bake.main(["--world", str(self.root), "--out", str(self.out.parent / "again"), "--max-zoom", "1"])
        out, old = bake_again()
        names = json.loads((out / "world.json").read_text())["meta"]["tiles"]
        self.assertEqual(old, len(names))
        self.assertLessEqual(names.items(), self.data["meta"]["tiles"].items())
        whole = (out / f"tiles/0/0_0.{names['0/0/0']}.png").read_bytes()
        one = next(p for p in tiles.store().glob("*.png") if p.read_bytes() == whole)
        one.write_bytes(whole[:-9])  # cut short: made again without a word
        _, old = bake_again()
        self.assertEqual((old, one.read_bytes()), (len(names) - 1, whole))
        # A whole tile under the wrong name: drawing some again finds it out.
        other = next(p for p in tiles.store().glob("*.png") if p != one)
        one.unlink()
        wrong = one.with_name(f"{one.name.split('.')[0]}.{other.name.split('.', 1)[1]}")
        wrong.write_bytes(other.read_bytes())
        again, tiles.AGAIN = tiles.AGAIN, 1
        try:
            self.assertRaises(tiles.Stale, bake_again)
        finally:
            tiles.AGAIN = again
            wrong.unlink()

    def broken(self, change):
        data = json.loads(json.dumps(self.data))
        change(data)
        tiles, found = check.Tiles(self.out, data["meta"]["tiles"]), []
        check.check_cover(data, tiles, found.append)
        check.check_records(data, tiles, found.append)
        check.check_rivers(data, tiles, found.append)
        check.check_against(data, self.data, "ex-town", found.append)
        return " / ".join(found)

    def test_the_checker_notices_faults(self):
        river = next(k for k, ln in enumerate(self.data["lines"]) if ln["id"] == "ex-river")
        for change, words in (
            (lambda d: d["lines"][river]["points"][3].__setitem__(2, 99999), "climbs"),
            (lambda d: d["lines"][river].__setitem__("points", d["lines"][river]["points"][:4]), "ends on dry land"),
            (lambda d: d["lines"][river]["points"].__delitem__(slice(-30, None)), "ends on dry land"),
            (lambda d: [p.__setitem__(2, p[2] + 200) for ln in d["lines"] if ln["id"] == "ex-brook" for p in ln["points"]], "ft above its water"),
            (lambda d: d["meta"]["tiles"].pop("2/0/0"), "2/0/0 is missing"),
            (lambda d: d["places"][0].__setitem__("elevFt", -5), "under water"),
            (lambda d: d["places"][0].__setitem__("src", []), "names no source"),
            (lambda d: d["places"][0]["fills"].append({"what": "a", "why": "b", "basis": "history", "src": []}), "no source"),
            (lambda d: d["places"][2]["pos"].__setitem__(0, -200), "ex-hill moved"),
            (lambda d: d["places"].pop(2), "ex-hill has gone"),
        ):
            self.assertIn(words, self.broken(change))

    def test_the_checker_notices_a_step_between_tiles(self):
        names = self.data["meta"]["tiles"]
        tiles, found = check.Tiles(self.out, names), []
        tiles.data["2/0/0"][0][100, 257] += 8
        check.check_tiles(tiles, found.append)
        self.assertIn("tile 2/0/0 and its east neighbour differ in heights", found)


if __name__ == "__main__":
    unittest.main()
