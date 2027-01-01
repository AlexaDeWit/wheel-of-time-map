"""The journeys in research/journeys/ name real places, give their chapters and say what is inferred. See docs/FORMAT.md."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BY = {"foot", "horse", "cart", "riverboat", "ship", "ways", "gateway", "portal-stone", "power", "dream"}
QUOTE = re.compile(r"[\"\u201c]([^\"\u201c\u201d]+)[\"\u201d]")


def problems(book, known):
    """Everything wrong with one book's journeys, as a list of sentences."""
    out, ids = [], {j["id"] for j in book["journeys"]}
    if len(ids) != len(book["journeys"]):
        out.append(f"{book['title']}: two journeys share an id")
    for j in book["journeys"]:
        if "from" in j and j["from"] not in ids:
            out.append(f"{j['id']}: goes on from {j['from']}, which isn't here")
        if len(j["stops"]) < 2 or not j["who"]:
            out.append(f"{j['id']}: needs travellers and at least two stops")
        for s in j["stops"]:
            at, near = f"{j['id']}: {s['what'][:50]}", s.get("near", [])
            if ("at" in s) == bool(near):
                out.append(f"{at}: needs either at or near")
            out += [f"{at}: no place {i}" for i in [*near, *([s["at"]] if "at" in s else [])] if i not in known]
            if s["basis"] not in ("book", "inferred") or (s["basis"] == "inferred" and not s.get("why")):
                out.append(f"{at}: must be book, or inferred with a why")
            if not s["src"] or any(x["book"] != book["book"] or not x.get("ch") for x in s["src"]):
                out.append(f"{at}: needs a chapter of its own book")
            if s.get("by", "foot") not in BY:
                out.append(f"{at}: travels by {s['by']}?")
            if "days" in s and not 0 <= s["days"][0] <= s["days"][1]:
                out.append(f"{at}: days run from few to many")
    for d in book["doubts"]:
        out += [f"doubt: no place {i}" for i in d["about"] if i not in known]
    for text in re.findall(r'"(?:what|after|why|suggest)": "([^"]*)"', json.dumps(book, ensure_ascii=False)):
        if len(text) > 400 or any(len(q.split()) >= 12 for q in QUOTE.findall(text)):
            out.append(f"too long, or a long quotation: {text[:50]}")
    return out


class Journeys(unittest.TestCase):
    def test_records(self):
        load = lambda p: json.loads((ROOT / p).read_text())
        known = {f["id"] for name in ("places", "lines", "regions") for f in load(f"world/skeleton/{name}.json")}
        known |= {f["id"] for f in load("world/skeleton/geometry.json")["features"] if f["kind"] == "river"}
        files = sorted((ROOT / "research/journeys").glob("*.json"))
        self.assertTrue(files)
        self.assertEqual([x for p in files for x in problems(json.loads(p.read_text()), known)], [])

    def test_catches_an_unknown_place_and_a_missing_chapter(self):
        stop = {"at": "here", "what": "They rest.", "basis": "book", "src": [{"book": "X", "ch": 1}]}
        bad = {"title": "X", "book": "X", "doubts": [], "journeys": [
            {"id": "a", "who": ["One"], "stops": [stop, {**stop, "at": "nowhere"}, {**stop, "src": []}]}]}
        self.assertEqual(len(problems(bad, {"here"})), 2)


if __name__ == "__main__":
    unittest.main()
