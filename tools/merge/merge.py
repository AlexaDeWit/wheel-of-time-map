#!/usr/bin/env python3
"""Merge the research files by id into world/skeleton/merged.json.

Nothing is dropped: when files disagree the best-supported value wins and the
others are kept under the feature's "alternatives" and listed in the report.

  python3 tools/merge/merge.py [--research research] [--out world/skeleton]
"""
import argparse
import difflib
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
KINDS = {
    "place": "city town village farm inn fortress ruin stedding waygate portal-stone pass peak island monument battlefield other",
    "region": "nation former-nation continent ocean sea bay lake forest swamp desert plain hills blight island-group other",
    "line": "river road coast cliff wall border other",
    "range": "mountains hills",
}
KINDS = {k: set(v.split()) for k, v in KINDS.items()}
REQUIRED = ("id", "name", "kind", "type", "src", "confidence", "stated")
CONF = {"high": 2, "medium": 1, "low": 0}
HOWS = set("direction on in near between upstream downstream mouth source north-end south-end borders".split())
QUANTITY = ("miles", "miles_range", "leagues", "leagues_range", "leagues_min", "leagues_max", "days", "days_range", "mode")
LISTS = ("aliases", "landmarks", "changes", "passes", "towns", "src")  # unioned
OWN = ("id", "rel", "confidence", "stated", *LISTS)                   # handled apart from the vote


def slug(s):
    s = re.sub(r"[\u2019']", "", s.lower())
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return re.sub(r"^the-", "", s)


def key(v):
    return json.dumps(v, sort_keys=True, ensure_ascii=False)


def union(*lists):
    out, seen = [], set()
    for items in lists:
        for v in items or []:
            k = key(v)
            if k not in seen:
                seen.add(k)
                out.append(v)
    return out


def rank(f):
    return (bool(f.get("stated")), CONF.get(f.get("confidence"), 0), len(f.get("src") or []))


def map_refs(f, fn):
    """Apply fn to every id a feature refers to, in place."""
    def path(items):
        out = []
        for e in items:
            if isinstance(e, str):
                e = fn(e)
            elif isinstance(e, dict) and isinstance(e.get("near"), str):
                e = {**e, "near": fn(e["near"])}
            out.append(e)
        return out
    if isinstance(f.get("region"), str):
        f["region"] = fn(f["region"])
    if isinstance(f.get("tributary_of"), str):
        f["tributary_of"] = fn(f["tributary_of"])
    for r in f.get("rel") or []:
        to = r.get("to")
        if isinstance(to, str):
            r["to"] = fn(to)
        elif isinstance(to, list):
            r["to"] = [fn(t) if isinstance(t, str) else t for t in to]
    for k in ("path", "outline"):
        if isinstance(f.get(k), list):
            f[k] = path(f[k])
    if isinstance(f.get("bounds"), dict):
        f["bounds"] = {k: ([fn(x) for x in v] if isinstance(v, list) else fn(v) if isinstance(v, str) else v)
                       for k, v in f["bounds"].items()}
    for k in ("passes", "towns"):
        if isinstance(f.get(k), list):
            f[k] = [fn(v) if isinstance(v, str) else v for v in f[k]]


def problems_in(f):
    out = [f"missing {k}" for k in REQUIRED if k not in f]
    if f.get("kind") not in KINDS:
        out.append(f"unknown kind {f.get('kind')!r}")
    elif f.get("type") not in KINDS[f["kind"]]:
        out.append(f"unknown {f['kind']} type {f.get('type')!r}")
    if f.get("confidence") not in CONF:
        out.append(f"unknown confidence {f.get('confidence')!r}")
    out += [f"unknown rel {r.get('how')!r}" for r in f.get("rel") or [] if r.get("how") not in HOWS]
    return out


def merge_feature(entries):
    """entries: [(file, feature)] for one id. Returns merged feature and disagreements."""
    entries = sorted(entries, key=lambda e: rank(e[1]), reverse=True)
    best = entries[0][1]
    out, alternatives = {"id": best["id"]}, {}
    for k in dict.fromkeys(k for _, f in entries for k in f if k not in OWN):
        options = [(n, f[k]) for n, f in entries if f.get(k) is not None]
        if not options:
            continue
        out[k] = options[0][1]
        others = [{"file": n, "value": v} for n, v in options[1:] if key(v) != key(out[k])]
        if others:
            alternatives[k] = others
    if "importance" in out:  # the more prominent reading, so nothing vanishes from the map
        out["importance"] = min(f["importance"] for _, f in entries if f.get("importance"))
        alternatives.pop("importance", None)
    for k in LISTS:
        v = union(*(f.get(k) for _, f in entries))
        if v:
            out[k] = v
    marks = [{"pos": f["pos"], "pos_err": f.get("pos_err"), "file": n} for n, f in entries if f.get("pos")]
    if marks:  # estimates, so every one of them pulls a little
        out["estimates"] = marks
        alternatives.pop("pos", None)
        alternatives.pop("pos_err", None)
    names = {f["name"] for _, f in entries if f.get("name")} - {out.get("name")}
    if names:
        out["aliases"] = union(out.get("aliases"), sorted(names))
        alternatives.pop("name", None)
    rel = []
    for n, f in entries:
        for r in f.get("rel") or []:
            r = {**r}
            r.setdefault("stated", f.get("stated", False))
            r.setdefault("confidence", f.get("confidence", "low"))
            r.setdefault("src", f.get("src") or [])
            r["file"] = n
            rel.append(r)
    seen = {}
    for r in rel:  # the same statement found by two threads counts once
        k = key({x: v for x, v in r.items() if x in ("to", "how", "dir", *QUANTITY)})
        if k in seen:
            seen[k]["src"] = union(seen[k]["src"], r["src"])
        else:
            seen[k] = r
    if seen:
        out["rel"] = list(seen.values())
    out["confidence"], out["stated"] = best.get("confidence", "low"), bool(best.get("stated"))
    out["files"] = [n for n, _ in entries]
    if alternatives:
        out["alternatives"] = alternatives
    return out


def refs(f):
    found = []
    map_refs(json.loads(json.dumps(f)), lambda i: found.append(i) or i)
    return found


def shifted(f, name, fixes):
    """Move hand-estimated coordinates whose reference point was solved somewhere else."""
    def move(p):
        for c in fixes.get("shift_estimates", []):
            x0, y0, x1, y1 = c["box"]
            if c["file"] == name and x0 <= p[0] <= x1 and y0 <= p[1] <= y1:
                return [p[0] + c["by"][0], p[1] + c["by"][1]]
        for c in fixes.get("scale_estimates", []):
            if c["file"] == name:
                return [round(p[0] * c["by"][0], 1), round(p[1] * c["by"][1], 1)]
        return p
    if isinstance(f.get("pos"), list):
        f["pos"] = move(f["pos"])
    for k in ("path", "outline"):
        if isinstance(f.get(k), list):
            f[k] = [move(e) if isinstance(e, list) else e for e in f[k]]


def correct(doc, fixes):
    """Apply corrections.json, keeping the replaced value as an alternative."""
    by = {f["id"]: f for f in doc["features"]}
    for f in fixes.get("add", []):
        if f["id"] not in by:
            by[f["id"]] = {**f, "files": ["corrections"]}
    for c in fixes.get("set", []):
        f = by.get(c["id"])
        if f is not None:
            f.setdefault("alternatives", {}).setdefault(c["field"], []).insert(0, {"file": ", ".join(f["files"]), "value": f.get(c["field"])})
            f[c["field"]] = c["value"]
    for c in fixes.get("add_rel", []):
        for i in c["ids"]:
            if i in by:
                by[i].setdefault("rel", []).append({**c["rel"], "file": "corrections"})
    for c in fixes.get("drop_estimates", []):
        for i in c["ids"]:
            f = by.get(i)
            if f and f.get("estimates"):
                f["dropped_estimates"] = [e for e in f["estimates"] if e["file"] == c["file"]]
                f["estimates"] = [e for e in f["estimates"] if e["file"] != c["file"]]
                f["pos"] = f["estimates"][0]["pos"] if f["estimates"] else None
    doc["features"] = [by[i] for i in sorted(by)]
    for d in doc["distances"]:
        if fixes.get("rj_unit") and "unit" not in d and d.get("src") and all(s.get("book") == "RJ" for s in d["src"]) and d["from"] != d["to"]:
            d["unit"] = fixes["rj_unit"]
        for c in fixes.get("set_distances", []):
            if {d["from"], d["to"]} == set(c["pair"]):
                d.update({k: v for k, v in c.items() if k != "pair"})
        for c in fixes.get("ignore_distances", []):
            if {d["from"], d["to"]} == set(c["pair"]) and c.get("leagues") in (None, d.get("leagues")) and (not c.get("days") or "days" in d or "days_range" in d):
                d["ignored"] = c["why"]


def merge(files, aliases=None, fixes=None):
    """files: {name: parsed json}. Returns (merged document, report dict)."""
    aliases = aliases or {}

    def canon(i):
        seen = set()
        while i in aliases and i not in seen:
            seen.add(i)
            i = aliases[i]
        return i

    by_id, invalid, distances, conflicts = {}, [], [], []
    for name, doc in sorted(files.items()):
        for f in doc.get("features") or []:
            f = json.loads(json.dumps(f))
            bad = problems_in(f)
            if bad:
                invalid.append({"file": name, "id": f.get("id"), "problems": bad})
            if not f.get("id"):
                continue
            f["id"] = canon(f["id"])
            map_refs(f, canon)
            shifted(f, name, fixes or {})
            by_id.setdefault(f["id"], []).append((name, f))
        for d in doc.get("distances") or []:
            distances.append({**d, "from": canon(d.get("from")), "to": canon(d.get("to")), "file": name})
        for c in doc.get("conflicts") or []:
            conflicts.append({**c, "about": canon(c["about"]) if isinstance(c.get("about"), str) else c.get("about"), "file": name})

    doc = {"features": [merge_feature(by_id[i]) for i in sorted(by_id)], "distances": distances}
    correct(doc, fixes or {})
    features = doc["features"]
    known = {f["id"] for f in features}
    names = {}
    for f in features:
        for n in [f.get("name") or "", *f.get("aliases", [])]:
            if isinstance(n, str):
                names.setdefault(slug(n), set()).add(f["id"])

    unknown = {}
    for f in features:
        for r in refs(f):
            if r not in known:
                unknown.setdefault(r, set()).add(f["id"])
    for d in distances:
        for r in (d["from"], d["to"]):
            if r not in known:
                unknown.setdefault(str(r), set()).add("a distance")
    unresolved = []
    for r in sorted(unknown):
        near = sorted(names.get(slug(r), set())) or difflib.get_close_matches(r, known, 3, 0.8)
        unresolved.append({"id": r, "used_by": sorted(unknown[r]), "maybe": near})
    same_name = [sorted(v) for v in names.values() if len(v) > 1]

    # One statement can be recorded by several threads.
    uniq = {}
    for d in sorted(distances, key=rank, reverse=True):
        k = key({x: v for x, v in d.items() if x in ("from", "to", *QUANTITY)})
        if k in uniq:
            uniq[k]["src"] = union(uniq[k].get("src"), d.get("src"))
        else:
            uniq[k] = d
    doc = {"format": 1, "files": sorted(files), "features": features, "distances": list(uniq.values()), "conflicts": conflicts,
           **{k: v for n, d in sorted(files.items()) for k, v in d.items() if k in ("globe", "scale")}}
    report = {"invalid": invalid, "unresolved": unresolved, "same_name": sorted(set(map(tuple, same_name)))}
    return doc, report


def report_md(doc, rep):
    o = ["# Merge report", "", f"{len(doc['features'])} features and {len(doc['distances'])} distances from {', '.join(doc['files']) or 'no files'}.", ""]
    o += ["## Records that break the format", ""]
    o += [f"- `{x['id']}` ({x['file']}): {'; '.join(x['problems'])}" for x in rep["invalid"]] or ["None."]
    o += ["", "## Ids nobody defined", ""]
    o += [f"- `{x['id']}` used by {', '.join(x['used_by'][:6])}" + (f". Perhaps {', '.join(x['maybe'])}" if x["maybe"] else "") for x in rep["unresolved"]] or ["None."]
    o += ["", "## Ids sharing a name", ""]
    o += [f"- {', '.join(x)}" for x in rep["same_name"]] or ["None."]
    o += ["", "## Values that differ between files", ""]
    rows = [f"- `{f['id']}` {k}: kept {short(f[k])}; also " + "; ".join(f"{short(a['value'])} ({a['file']})" for a in v)
            for f in doc["features"] for k, v in f.get("alternatives", {}).items() if k not in ("look", "terrain")]
    o += rows or ["None."]
    o += ["", "## Conflicts the researchers recorded", ""]
    o += [f"- `{c.get('about')}`: {c.get('claim_a')} / {c.get('claim_b')}. Suggested: {c.get('suggest', 'nothing')}" for c in doc["conflicts"]] or ["None."]
    return "\n".join(o) + "\n"


def short(v):
    s = v if isinstance(v, str) else json.dumps(v, ensure_ascii=False)
    return s if len(s) < 90 else s[:87] + "..."


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--research", type=pathlib.Path, default=ROOT / "research")
    ap.add_argument("--out", type=pathlib.Path, default=ROOT / "world/skeleton")
    a = ap.parse_args()
    files = {}
    for p in sorted(a.research.glob("*.json")):
        try:
            files[p.stem] = json.loads(p.read_text())
        except ValueError as e:
            sys.exit(f"{p}: not valid JSON: {e}")
    doc, rep = merge(files, json.loads((ROOT / "tools/merge/aliases.json").read_text())["ids"],
                     json.loads((ROOT / "tools/merge/corrections.json").read_text()))
    a.out.mkdir(parents=True, exist_ok=True)
    (a.out / "merged.json").write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
    (a.out / "merge-report.md").write_text(report_md(doc, rep))
    print(f"{len(doc['features'])} features, {len(doc['distances'])} distances, {len(rep['invalid'])} invalid records, {len(rep['unresolved'])} undefined ids")


if __name__ == "__main__":
    main()
