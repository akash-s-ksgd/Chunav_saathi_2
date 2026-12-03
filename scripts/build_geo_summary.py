#!/usr/bin/env python3
"""
Build a compact geo summary for the interactive India map:
  - per-state bbox (from its district polygons)
  - per-district centroid + bbox
  - mapping from geojson st_nm -> state id used by the app (states.json)

Output: public/geo/summary.json
"""

import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GEO = os.path.join(ROOT, "public", "geo")
OUT = os.path.join(GEO, "summary.json")

# geojson st_nm -> states.json id
NAME_TO_ID = {
    "andaman and nicobar islands": "AN",
    "andaman & nicobar island": "AN",
    "andhra pradesh": "AP",
    "arunachal pradesh": "AR",
    "assam": "AS",
    "bihar": "BR",
    "chandigarh": "CH",
    "chhattisgarh": "CG",
    "dadra & nagar haveli": "DH",
    "dadra and nagar haveli and daman and diu": "DH",
    "dnh and dd": "DH",
    "dnh-and-dd": "DH",
    "goa": "GA",
    "gujarat": "GJ",
    "haryana": "HR",
    "himachal pradesh": "HP",
    "jammu & kashmir": "JK",
    "jammu and kashmir": "JK",
    "jharkhand": "JH",
    "karnataka": "KA",
    "kerala": "KL",
    "ladakh": "LA",
    "lakshadweep": "LD",
    "madhya pradesh": "MP",
    "maharashtra": "MH",
    "manipur": "MN",
    "meghalaya": "ML",
    "mizoram": "MZ",
    "nagaland": "NL",
    "nct of delhi": "DL",
    "delhi": "DL",
    "odisha": "OD",
    "orissa": "OD",
    "puducherry": "PY",
    "punjab": "PB",
    "rajasthan": "RJ",
    "sikkim": "SK",
    "tamil nadu": "TN",
    "telangana": "TS",
    "tripura": "TR",
    "uttar pradesh": "UP",
    "uttarakhand": "UK",
    "west bengal": "WB",
}

# states.json id -> name (for reverse checks)
states = json.load(open(os.path.join(ROOT, "src", "data", "revamp", "states.json")))
ID_TO_NAME = {s["id"]: s["name"] for s in states}

slug_re = re.compile(r"[^a-z0-9]+")


def slug(name):
    return slug_re.sub("-", name.lower()).strip("-")


def iter_coords(geom):
    t = geom["type"]
    if t == "Polygon":
        yield from geom["coordinates"][0]
    elif t == "MultiPolygon":
        for poly in geom["coordinates"]:
            yield from poly[0]
    elif t == "GeometryCollection":
        for g in geom["geometries"]:
            yield from iter_coords(g)


def bbox_and_centroid(geom):
    xs, ys = [], []
    for x, y in iter_coords(geom):
        xs.append(x)
        ys.append(y)
    if not xs:
        return None, None
    bbox = [min(xs), min(ys), max(xs), max(ys)]
    # area-weighted-ish centroid: use bbox centre (good enough for demo dots)
    centroid = [(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2]
    return bbox, centroid


def main():
    districts_dir = os.path.join(GEO, "districts")
    summary = {"states": {}, "districts": {}}
    seen = set()

    for fname in sorted(os.listdir(districts_dir)):
        if not fname.endswith(".geojson"):
            continue
        data = json.load(open(os.path.join(districts_dir, fname)))
        districts = []
        state_ids = set()
        for f in data.get("features", []):
            props = f.get("properties", {})
            st_nm = props.get("st_nm", "")
            dname = props.get("district", "")
            sid = NAME_TO_ID.get(st_nm.lower())
            if sid is None:
                print(f"WARN unmapped state name: {st_nm!r}")
                continue
            state_ids.add(sid)
            bbox, centroid = bbox_and_centroid(f["geometry"])
            if not bbox or not dname:
                continue
            # skip duplicate (some files mix 2011 and 2019 splits)
            key = (sid, dname.lower())
            if key in seen:
                continue
            seen.add(key)
            districts.append({
                "district": dname,
                "st_nm": st_nm,
                "stateId": sid,
                "bbox": [round(v, 4) for v in bbox],
                "centroid": [round(v, 4) for v in centroid],
            })
        if not districts:
            continue
        for sid in state_ids:
            bxs = [d["bbox"] for d in districts if d["stateId"] == sid]
            sds = [d for d in districts if d["stateId"] == sid]
            if not bxs:
                continue
            sb = [
                min(b[0] for b in bxs), min(b[1] for b in bxs),
                max(b[2] for b in bxs), max(b[3] for b in bxs),
            ]
            summary["states"][sid] = {
                "name": ID_TO_NAME.get(sid, state_ids and sid),
                "file": fname,
                "bbox": [round(v, 4) for v in sb],
                "districtCount": len(sds),
            }
            summary["districts"][sid] = sorted(sds, key=lambda d: d["district"])

    with open(OUT, "w") as f:
        json.dump(summary, f)
    n_states = len(summary["states"])
    n_d = sum(len(v) for v in summary["districts"].values())
    print(f"summary.json: {n_states} states, {n_d} districts")
    missing = set(ID_TO_NAME) - set(summary["states"])
    if missing:
        print("missing state ids:", sorted(missing))


if __name__ == "__main__":
    main()
