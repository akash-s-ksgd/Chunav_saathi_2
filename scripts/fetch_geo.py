#!/usr/bin/env python3
"""
Regenerate public/geo for the ChunavSaathi map explorer from the public
udit-001/india-maps-data dataset (via jsDelivr CDN):

  1. public/geo/districts/<state>.geojson  — per-state district boundaries
     (downloaded as-is; app only reads `district` + `st_nm` properties).
  2. public/geo/india-states.geojson       — 36 state/UT polygons, built
     by dissolving the district-level India file with shapely and
     simplifying lightly (~1 km) to keep the payload small.
  3. public/geo/summary.json               — per-state/district bbox +
     centroids (delegates to build_geo_summary.py).

Run:  python3 scripts/fetch_geo.py
Deps: requests (or urllib), shapely  —  pip install shapely
"""

import json
import os
import subprocess
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GEO = os.path.join(ROOT, "public", "geo")
DIST = os.path.join(GEO, "districts")

CDN = "https://cdn.jsdelivr.net/gh/udit-001/india-maps-data@main/geojson"

# state/UT slugs as used by the CDN (file names) — kept in sync with
# the `file` field recorded in summary.json by build_geo_summary.py.
STATES = [
    "andaman-and-nicobar-islands", "andhra-pradesh", "arunachal-pradesh",
    "assam", "bihar", "chandigarh", "chhattisgarh", "dnh-and-dd", "goa",
    "gujarat", "haryana", "himachal-pradesh", "jammu-and-kashmir",
    "jharkhand", "karnataka", "kerala", "ladakh", "lakshadweep",
    "madhya-pradesh", "maharashtra", "manipur", "meghalaya", "mizoram",
    "nagaland", "odisha", "puducherry", "punjab", "rajasthan", "sikkim",
    "tamil-nadu", "telangana", "tripura", "uttar-pradesh", "uttarakhand",
    "west-bengal", "delhi",
]

SIMPLIFY_TOL = 0.008  # ~0.9 km — the base map is for orientation only


def get(url: str) -> bytes:
    print(f"GET {url}")
    with urllib.request.urlopen(url, timeout=120) as r:
        return r.read()


def main() -> int:
    os.makedirs(DIST, exist_ok=True)

    # ── 1. district files (minified + rounded to ~100 m) ─────────
    # Full-precision files are ~5.6 MB total; rounding coordinates to
    # 3 decimals keeps the whole set around 3.4 MB with no visible
    # difference at state/district zoom levels.
    def rnd(coords):
        if isinstance(coords[0], list):
            return [rnd(c) for c in coords]
        return [round(coords[0], 3), round(coords[1], 3)]

    for slug in STATES:
        dest = os.path.join(DIST, f"{slug}.geojson")
        data = json.loads(get(f"{CDN}/states/{slug}.geojson"))
        for feat in data["features"]:
            geom = feat.get("geometry") or {}
            if geom.get("coordinates"):
                geom["coordinates"] = rnd(geom["coordinates"])
        with open(dest, "w") as f:
            json.dump(data, f, separators=(",", ":"), ensure_ascii=False)
    print(f"districts: wrote {len(STATES)} files")

    # ── 2. india base map (state polygons) ───────────────────────
    try:
        from shapely.geometry import shape
        from shapely.ops import transform, unary_union
    except ImportError:
        print(
            "shapely not installed — skipping india-states.geojson rebuild.\n"
            "  pip install shapely  (the districts files are already updated)"
        )
        return 0

    india = json.loads(get(f"{CDN}/india.geojson"))
    by_state: dict[str, list] = {}
    for feat in india["features"]:
        by_state.setdefault(feat["properties"]["st_nm"], []).append(feat["geometry"])

    def simplify_coords(x: float, y: float):
        return (round(x, 4), round(y, 4))

    features = []
    for name, geoms in sorted(by_state.items()):
        merged = unary_union([shape(g) for g in geoms]).simplify(SIMPLIFY_TOL)
        features.append(
            {
                "type": "Feature",
                "properties": {"st_nm": name},
                "geometry": transform(simplify_coords, merged).__geo_interface__,
            }
        )

    out = {"type": "FeatureCollection", "features": features}
    dest = os.path.join(GEO, "india-states.geojson")
    with open(dest, "w") as f:
        json.dump(out, f, separators=(",", ":"), ensure_ascii=False)
    print(f"india-states.geojson: {len(features)} states, {os.path.getsize(dest) // 1024} KB")

    # ── 3. summary ───────────────────────────────────────────────
    r = subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "build_geo_summary.py")])
    return r.returncode


if __name__ == "__main__":
    raise SystemExit(main())
