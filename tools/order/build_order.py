"""Works out what to build first: the most story for the fewest new parts. See docs/STRUCTURES.md.

Run `python3 tools/order/build_order.py` after changing research/structures, scenes or locations.
"""
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "research/build-order.json"
WORTH = 2  # one point of worth counts as much as a scene of weight 2


def load(path):
    return json.loads((ROOT / path).read_text())


def read():
    scenes = [s for p in sorted((ROOT / "research/scenes").glob("*.json")) for s in json.loads(p.read_text())["scenes"]]
    files = [json.loads(p.read_text()) for p in sorted((ROOT / "research/structures").glob("*.json"))]
    rows = [r for f in files for r in f.get("structures", [])]
    ways = [w for f in files for w in f.get("ways", [])]
    return scenes, load("research/locations.json")["locations"], rows, ways


def values(scenes, locations, rows, ways):
    """How much story a building carries: its own scenes, or for ordinary houses the scenes in the streets around them."""
    told, streets = defaultdict(int), defaultdict(int)
    for s in scenes:
        told[s["at"]] += s["weight"]
    inside = defaultdict(int)
    for l in locations:
        inside[l.get("in", l["id"])] += told[l["id"]]
        if l["outdoors"] and l["kind"] in ("village", "town", "city", "street", "farm"):
            for p in [l["place"]] if "place" in l else l["near"]:
                streets[p] += told[l["id"]]
    ordinary = {e for w in ways for e in w.get("examples", [])}
    out = {}
    for r in rows:
        story = inside[r["id"]]
        if r["id"] in ordinary:
            story += sum(streets[p] for p in ([r["place"]] if "place" in r else r["near"]))
        out[r["id"]] = story + WORTH * r["worth"]
    return out


def order(rows, ways, value):
    """Take the kit that gives the most value for each part nobody has made yet, again and again."""
    kits = {w["id"]: {"parts": w["parts"], "rows": []} for w in ways}
    for r in rows:
        if r["make"]["how"] != "one-off":
            kits[r["people"]]["rows"].append(r)
    made, out = set(), []
    todo = {k for k, v in kits.items() if v["rows"]}
    while todo:
        def gain(k):
            return sum(value[r["id"]] for r in kits[k]["rows"]) / (1 + len(set(kits[k]["parts"]) - made))
        people = max(sorted(todo), key=gain)
        todo.remove(people)
        parts = kits[people]["parts"]
        best = sorted(kits[people]["rows"], key=lambda r: (-value[r["id"]] / (1 + len(r["make"].get("unique", []))), r["id"]))
        out.append({"people": people, "value": sum(value[r["id"]] for r in best),
                    "new_parts": [p for p in parts if p not in made], "have": [p for p in parts if p in made],
                    "buildings": [{"id": r["id"], "value": value[r["id"]], "unique": len(r["make"].get("unique", []))} for r in best]})
        made |= set(parts)
    return out


def build():
    scenes, locations, rows, ways = read()
    value = values(scenes, locations, rows, ways)
    alone = sorted((r for r in rows if r["make"]["how"] == "one-off"), key=lambda r: (-value[r["id"]], r["id"]))
    return {"kits": order(rows, ways, value),
            "one_offs": [{"id": r["id"], "value": value[r["id"]], "unique": len(r["make"]["unique"])} for r in alone]}


def text(d):
    """One building to a line, so that a change is easy to see."""
    j = lambda x: json.dumps(x, ensure_ascii=False)
    kits = ",\n".join(
        f'    {{"people": {j(k["people"])}, "value": {k["value"]},\n     "new_parts": {j(k["new_parts"])},\n     "have": {j(k["have"])},\n     "buildings": [\n'
        + ",\n".join("       " + j(b) for b in k["buildings"]) + "]}" for k in d["kits"])
    return '{\n  "kits": [\n' + kits + '\n  ],\n  "one_offs": [\n' + ",\n".join("    " + j(r) for r in d["one_offs"]) + "\n  ]\n}\n"


if __name__ == "__main__":
    OUT.write_text(text(build()))
    print(f"wrote {OUT.relative_to(ROOT)}")
