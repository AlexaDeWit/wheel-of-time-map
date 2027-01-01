"""The peoples in research/peoples/ stay sourced, short and plain about what is not from the books. See docs/PEOPLES.md."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BOOKS = {"NS", "EotW", "TGH", "TDR", "TSR", "TFoH", "LoC", "ACoS", "TPoD", "WH", "CoT", "KoD", "TGS", "ToM", "AMoL", "World", "Companion"}
ABOUT = {"homes", "town", "power", "dress", "work", "food", "customs", "worship", "feasts", "death", "neighbours"}
QUOTE = re.compile(r"[\"\u201c]([^\"\u201c\u201d]+)[\"\u201d]")


def problems(name, r, regions, places):
    """Everything wrong with one record, as a list of sentences."""
    out = []
    if r["id"] != name:
        out.append(f"{name}: its id is {r['id']}")
    out += [f"{name}: no region {i}" for i in r["regions"] if i not in regions] + [f"{name}: no place {i}" for i in r["places"] if i not in places]
    for group in ("details", "above"):
        for d in r[group]:
            at = f"{name}: {d['what'][:50]}"
            if group == "details" and d["about"] not in ABOUT:
                out.append(f"{at}: about {d['about']}?")
            if d["basis"] not in ("book", "inferred", "history", "guess"):
                out.append(f"{at}: basis {d['basis']}?")
            if d["basis"] != "book" and not d.get("why"):
                out.append(f"{at}: not from the books, so it needs a why")
            if d["basis"] == "history":
                if not d["src"] or not all(s.get("work") for s in d["src"]):
                    out.append(f"{at}: history needs the work it comes from")
            elif d["basis"] != "guess" and (not d["src"] or any(s.get("book") not in BOOKS for s in d["src"])):
                out.append(f"{at}: needs a book as its source")
            if len(d["what"]) > 260:
                out.append(f"{at}: too long")
            if any(len(q.split()) >= 12 for q in QUOTE.findall(d["what"])):
                out.append(f"{at}: quotes the books at length")
            if group == "above" and any(i not in places for i in d["drawn"]):
                out.append(f"{at}: drawn at an unknown place")
    return out


class Peoples(unittest.TestCase):
    def setUp(self):
        load = lambda p: json.loads((ROOT / p).read_text())
        self.regions = {r["id"] for r in load("world/skeleton/regions.json")}
        self.places = {p["id"]: p for p in load("world/skeleton/places.json")}
        self.all = {p.stem: json.loads(p.read_text()) for p in sorted((ROOT / "research/peoples").glob("*.json"))}

    def test_records(self):
        self.assertGreater(len(self.all), 20)
        found = [x for name, r in self.all.items() for x in problems(name, r, self.regions, self.places)]
        self.assertEqual(found, [])

    def test_every_settled_place_has_a_people(self):
        known = {c for r in self.all.values() for c in r["cultures"]} | {"generic", "aridhol", "shadow"}
        self.assertEqual({p["culture"] for p in self.places.values() if p.get("culture")} - known, set())

    def test_catches_a_guess_posing_as_fact(self):
        bad = {"id": "x", "regions": [], "places": [], "above": [], "details": [
            {"about": "homes", "what": "Round huts.", "basis": "guess", "src": []},
            {"about": "homes", "what": "Square huts.", "basis": "book", "src": []},
            {"about": "homes", "what": "Terraced huts.", "basis": "history", "why": "Like real ones.", "src": []}]}
        self.assertEqual(len(problems("x", bad, set(), set())), 3)


if __name__ == "__main__":
    unittest.main()
