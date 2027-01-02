"""The scenes, locations and buildings in research/ name each other and real places, and say what is a guess. See docs/STRUCTURES.md."""
import json
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools/order"))

import build_order

BOOKS = {"NS", "EotW", "TGH", "TDR", "TSR", "TFoH", "LoC", "ACoS", "TPoD", "WH", "CoT", "KoD", "TGS", "ToM", "AMoL"}
BASIS = {"book", "inferred", "history", "guess"}
MAKE = {"recipe", "recipe-plus", "one-off"}
FARMS = {"none", "rare", "scattered", "regular", "dense"}
SIZES = {"S", "M", "L"}
STATES = {"missing", "gallery", "map"}
SLUG = re.compile(r"[a-z0-9]+(-[a-z0-9]+)*")
QUOTE = re.compile(r"[\"\u201c]([^\"\u201c\u201d]+)[\"\u201d]")


def repeats(ids):
    return [f"{i}: two records share this id" for i in sorted({i for i in ids if ids.count(i) > 1})]


def where(r, known):
    """A record stands at a place we can draw, or near something the world names."""
    at, near = r["id"], r.get("near", [])
    if ("place" in r) == bool(near):
        return [f"{at}: needs either place or near"]
    return [f"{at}: no place {i}" for i in near or [r["place"]] if i not in (known["any"] if near else known["places"])]


def told(at, line):
    """A line from the books has a chapter. Any other says why we believe it."""
    out = [] if line["basis"] in BASIS else [f"{at}: basis {line['basis']}?"]
    if line["basis"] == "book" and not line["src"]:
        out.append(f"{at}: says it is in the books but gives no chapter")
    if line["basis"] != "book" and not line.get("why"):
        out.append(f"{at}: {line['basis']} needs a why")
    return out + chapters(at, line["src"])


def chapters(at, src):
    return [f"{at}: unknown source {s}" for s in src
            if s["book"] not in BOOKS | {"Companion", "World"} or (s["book"] in BOOKS and not s.get("ch"))]


def wordy(at, record):
    texts, todo = [], [record]
    while todo:
        x = todo.pop()
        if isinstance(x, str):
            texts.append(x)
        elif isinstance(x, (dict, list)):
            todo += x.values() if isinstance(x, dict) else x
    return [f"{at}: too long, or a long quotation: {t[:40]}" for t in texts
            if len(t) > 300 or any(len(q.split()) >= 12 for q in QUOTE.findall(t))]


def scenes(book, known):
    out = []
    for s in book["scenes"]:
        at = f"{book['book']} {s['ch']}, {s['what'][:40]}"
        if s["at"] not in known["locations"] | known["any"]:
            out.append(f"{at}: no location {s['at']}")
        if s["weight"] not in range(1, 6):
            out.append(f"{at}: weight runs from 1 to 5")
        out += wordy(at, s)
    return out


def locations(rows, known):
    out = repeats([r["id"] for r in rows])
    for r in rows:
        out += where(r, known) + wordy(r["id"], r) + [p for l in r["looks"] for p in chapters(r["id"], l["src"])]
    return out


def structures(rows, known):
    out = repeats([r["id"] for r in rows])
    for r in rows:
        at = r["id"]
        if not SLUG.fullmatch(at):
            out.append(f"{at}: ids are small letters with hyphens")
        out += where(r, known) + wordy(at, r)
        if r["people"] not in known["peoples"]:
            out.append(f"{at}: no people {r['people']}")
        if r["make"]["how"] not in MAKE or (r["make"]["how"] != "recipe") != bool(r["make"].get("unique")):
            out.append(f"{at}: a recipe uses only kit parts, anything else names its unique parts")
        if r["worth"] not in range(1, 6) or not r["looks"]:
            out.append(f"{at}: needs looks and a worth from 1 to 5")
        if r["kind"] in ("inn", "tavern") and "sign" not in r:
            out.append(f"{at}: every inn has a sign")
        out += [p for line in r["looks"] + ([r["sign"]] if "sign" in r else []) for p in told(at, line)]
        out += [p for c in r.get("changes", []) for p in chapters(at, c["src"]) + ([] if c["src"] else [f"{at}: a change needs a chapter"])]
    return out


def land(rows, known):
    """Ruins, stedding and countryside: each stands somewhere, and every line says how we know."""
    return repeats([r["id"] for r in rows]) + [p for r in rows for p in where(r, known) + wordy(r["id"], r) + [q for l in r["looks"] for q in told(r["id"], l)]]


def to_build(plan, known):
    """Each thing still to build stands somewhere, and points at our records, at a chapter, or at a reason."""
    jobs = plan["jobs"]
    out = repeats([j["id"] for j in jobs]) + repeats([i["id"] for j in jobs for i in j["items"]])
    for j in jobs:
        out += [f"{j['id']}: no job {a} ranked above it" for a in j.get("after", []) if a not in {x["id"] for x in jobs[:jobs.index(j)]}]
        out += ([] if j["size"] in SIZES else [f"{j['id']}: size {j['size']}?"]) + wordy(j["id"], {k: v for k, v in j.items() if k != "items"})
        for i in j["items"]:
            at = i["id"]
            out += wordy(at, i) + chapters(at, i.get("src", []))
            out += [f"{at}: no place {p}" for p in i.get("at", []) if p not in known["any"]]
            out += [f"{at}: no record {r}" for r in i.get("from", []) if r not in known["records"]]
            if not SLUG.fullmatch(at) or i["size"] not in SIZES or i["state"] not in STATES or i["level"] not in range(len(plan["levels"])):
                out.append(f"{at}: needs a slug, a size, a state and a level")
            if (i["state"] == "missing" and i["level"] > 1) or (i["state"] == "map" and i["level"] == 0):
                out.append(f"{at}: {i['state']} can't be at level {i['level']}")
            if i.get("basis", "book") not in BASIS or ("basis" in i) != ("why" in i):
                out.append(f"{at}: a basis needs a why")
            if not any(k in i for k in ("from", "src", "basis")):
                out.append(f"{at}: needs a record, a chapter, or a basis and a why")
    return out


def load(path):
    return json.loads((ROOT / path).read_text())


class Structures(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        places = {p["id"] for p in load("world/skeleton/places.json")}
        cls.locations = load("research/locations.json")["locations"]
        cls.rows = [r for p in sorted((ROOT / "research/structures").glob("*.json")) for r in json.loads(p.read_text()).get("structures", [])]
        cls.known = {
            "places": places,
            "any": places | {x["id"] for n in ("regions", "lines") for x in load(f"world/skeleton/{n}.json")},
            "peoples": {p.stem for p in (ROOT / "research/peoples").glob("*.json")},
            "locations": {r["id"] for r in cls.locations},
        }

    def test_scenes(self):
        books = [load(p.relative_to(ROOT)) for p in sorted((ROOT / "research/scenes").glob("*.json"))]
        self.assertEqual({b["book"] for b in books}, BOOKS)
        self.assertEqual([x for b in books for x in scenes(b, self.known)], [])

    def test_locations(self):
        self.assertEqual(locations(self.locations, self.known), [])

    def test_structures(self):
        self.assertEqual(structures(self.rows, self.known), [])

    def test_a_place_that_changed_says_what_stood_when(self):
        stages, ids = load("research/structures/black-tower.json")["stages"], {r["id"] for r in self.rows}
        self.assertEqual([x for s in stages for x in s["stands"] if x not in ids], [])
        self.assertEqual([p for s in stages for p in chapters(s["what"], s["src"]) + wordy(s["what"], s)] + [s for s in stages if not s["src"]], [])

    def test_locations_inside_a_building_name_it(self):
        ids = {r["id"] for r in self.rows}
        self.assertEqual([l["id"] for l in self.locations if l.get("in", "") not in ids | {""}], [])

    def test_ways_of_building(self):
        ways, ids = load("research/structures/ways-of-building.json")["ways"], {r["id"] for r in self.rows}
        self.assertEqual({w["id"] for w in ways}, self.known["peoples"])
        self.assertEqual([p for w in ways for l in w["looks"] for p in told(w["id"], l)], [])
        self.assertEqual([x for w in ways for x in w.get("examples", []) if x not in ids], [])
        self.assertEqual([x for w in ways for x in w["parts"] if not SLUG.fullmatch(x)], [])

    def test_ruins_stedding_and_countryside(self):
        ruins, stedding, country = (load(f"research/{n}.json") for n in ("ruins", "stedding", "countryside"))
        for rows in (ruins["ruins"], stedding["stedding"], country["stretches"], country["outskirts"]):
            self.assertEqual(land(rows, self.known), [])
        self.assertEqual([p for l in ruins["why"] + stedding["common"] for p in told(l["about"], l)], [])
        self.assertLessEqual({r["farms"] for r in country["stretches"] + country["outskirts"]}, FARMS)

    def test_everything_left_to_build(self):
        records = self.known["locations"] | {r["id"] for r in self.rows} | {r["id"] for n in ("ruins", "stedding") for r in load(f"research/{n}.json")[n]}
        self.assertEqual(to_build(load("research/to-build.json"), {**self.known, "records": records}), [])

    def test_build_order_is_up_to_date(self):
        self.assertEqual(build_order.OUT.read_text(), build_order.text(build_order.build()), "run python3 tools/order/build_order.py")

    def test_catches_a_guess_without_a_reason_and_an_inn_without_a_sign(self):
        known = {"places": {"here"}, "any": {"here"}, "peoples": {"us"}}
        row = {"id": "a", "name": "A", "kind": "inn", "place": "here", "people": "us", "worth": 1, "make": {"how": "recipe"},
               "looks": [{"about": "roof", "what": "Thatch.", "basis": "guess", "src": []}]}
        self.assertEqual(structures([row], known), ["a: every inn has a sign", "a: guess needs a why"])


if __name__ == "__main__":
    unittest.main()
