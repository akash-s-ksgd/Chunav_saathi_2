#!/usr/bin/env python3
"""
Background OCR pipeline for ChunavSaathi constituent (electoral roll) data.

Downloads the ECI final-roll PDFs from the Chunav_saathi_2 repo
(demo-data/costituents), OCRs them with tesseract, and extracts:
  - assembly constituency / part (booth) metadata from page 1
  - individual voter records from the voter pages

Writes incrementally to  public/data/rolls.json
so the web app can consume partial results at any time.

Deps: pip install pymupdf   +  tesseract on PATH
Run:  python3 scripts/extract_rolls.py   (takes ~30–60 min)
"""

import json
import os
import re
import subprocess
import tempfile
import threading
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import fitz  # PyMuPDF

BASE = "https://raw.githubusercontent.com/akash-s-ksgd/Chunav_saathi_2/main/demo-data/costituents"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "data", "rolls.json")
CACHE = os.path.join(ROOT, "demo-data", "pdf-cache")
os.makedirs(os.path.dirname(OUT), exist_ok=True)
os.makedirs(CACHE, exist_ok=True)

FILES = [
    ("S10-152", 2025, f"{BASE}/2025-EROLLGEN-S10-152-FinalRoll-Revision1-ENG-{n}-WI.pdf")
    for n in range(1, 11)
] + [
    ("S10-150", 2026, f"{BASE}/2026-EROLLGEN-S10-150-SIR-FinalRoll-Revision1-ENG-{n}-WI.pdf")
    for n in (1, 3)
]

NAME_RE = re.compile(r"Name\s*[:\?]\s*(.+)")
REL_RE = re.compile(r"(Husbands?|Fathers?)\s+Name\s*[:\?]\s*(.+)", re.I)
HOUSE_RE = re.compile(r"House\s+Number\s*[:\?+]?\s*(\S+)", re.I)
AGE_RE = re.compile(r"Age\s*[:+>]\s*(\d{1,3})", re.I)
GENDER_RE = re.compile(r"Gender\s*[:+>}]\s*(\w+)", re.I)


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def fetch(url):
    fname = os.path.join(CACHE, url.rsplit("/", 1)[1])
    if os.path.exists(fname) and os.path.getsize(fname) > 10000:
        return fname
    for attempt in range(3):
        try:
            urllib.request.urlretrieve(url, fname)
            return fname
        except Exception as e:
            log(f"download retry {attempt + 1} for {url}: {e}")
            time.sleep(5)
    return None


_local = threading.local()


def _doc(path):
    if not hasattr(_local, "docs"):
        _local.docs = {}
    if path not in _local.docs:
        _local.docs[path] = fitz.open(path)
    return _local.docs[path]


def ocr_page_job(args):
    """Render+OCR page i of `path` in the calling thread (thread-local doc)."""
    path, i, dpi = args
    try:
        doc = _doc(path)
        pix = doc[i].get_pixmap(dpi=dpi)
        with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tf:
            img = tf.name
        try:
            pix.save(img)
            res = subprocess.run(
                ["tesseract", img, "-", "--psm", "6"],
                capture_output=True, text=True, timeout=240,
            )
            return i, res.stdout
        finally:
            os.unlink(img)
    except Exception:
        return i, ""


def ocr_all(path, page_range, dpi=160, workers=4):
    """OCR a range of pages in parallel; returns texts in page order."""
    jobs = [(path, i, dpi) for i in page_range]
    out = {}
    with ThreadPoolExecutor(max_workers=workers) as ex:
        for i, text in ex.map(ocr_page_job, jobs):
            out[i] = text
    return [out.get(i, "") for i in page_range]


def parse_header(text):
    """Extract AC / part / polling-station metadata from page 1."""
    lines = text.splitlines()

    ac = re.search(r"Assembly Constituency\s*[:,\?]\s*(\d+)\s*[-\u2013]\s*([A-Z ]+)", text)
    part = re.search(r"Part\s*No\s*[,\.:\?]\s*(\d+)", text, re.I)
    district = re.search(r"District\s*[:,\?]\s*(.+)", text)
    tehsil = re.search(r"Tehsil\s*[:,\?]\s*(.+)", text)
    village = re.search(r"(?:Main Town or\s*)Village\s*[:,\?]\s*(.+)", text)

    # The station name usually sits on its own "N - Name" line right after
    # the "No. and Name of Polling Station" label (layout varies by PDF).
    station_name = ""
    for i, l in enumerate(lines):
        if re.search(r"of\s+Polling\s+Station", l, re.I):
            for j in range(i, min(i + 4, len(lines))):
                m = re.match(r"^\s*\d+\s*[-\u2013]\s*([A-Za-z].{4,}?)\s*$", lines[j])
                if m and "Type" not in lines[j]:
                    station_name = m.group(1).strip()
                    break
        if station_name:
            break
    if not station_name:
        m = re.search(r"Polling\s+Station\s*:?\s*(?:\(Male[^)]*\)\s*)?\d+\s*[-\u2013]\s*([A-Za-z][^\n]{4,})", text)
        if m:
            station_name = m.group(1).strip()
    for cut in ("Number of Auxiliary", "Auxiliary Polling", "Address of", "NUMBER OF", "Total Pages"):
        idx = station_name.find(cut)
        if idx > 0:
            station_name = station_name[:idx]
    station_name = station_name.strip(" ,:")

    clean = lambda s: " ".join(s.split()) if s else ""
    return {
        "acNumber": ac.group(1) if ac else "",
        "acName": clean(ac.group(2)).title() if ac else "",
        "partNo": int(part.group(1)) if part else None,
        "pollingStation": station_name.title() if station_name else "",
        "district": clean(district.group(1)).title() if district else "",
        "tehsil": clean(tehsil.group(1)).title() if tehsil else "",
        "village": clean(village.group(1)).title() if village else "",
    }


# ── column-aware record parsing ────────────────────────────────
# ECI rolls print 3 voter records per row; OCR merges each row into
# 4 lines (Name / Relative / House / Age+Gender), one column each.
# We split every line on its label markers and zip the columns.

NAME_MARK = r"(?:Vott?e?r?s?'?s?)?(?:Name|Mame|Narme|Narne|Nane)"
NAME_SEG = re.compile(
    NAME_MARK + r"\s*[=:?>.\])|]+\s*(.{2,35}?)(?=\s*(?:" + NAME_MARK + r"|(?:Husbands?|Fath[ae]rs?)|(?:House))\b|\s+Photo|$)",
    re.I,
)
REL_SEG = re.compile(
    r"(Husbands?|Fath[ae]rs?)\s*Name\s*[=:?>.\])|]+\s*(.{2,35}?)(?=\s*(?:" + NAME_MARK + r"|(?:Husbands?|Fath[ae]rs?)|House|Others)\b|\s+Photo|$)",
    re.I,
)
HOUSE_SEG = re.compile(
    r"House\s+Number\s*[:,+>?=]*\s*(\S{1,8}?)(?=\s*Photo|\s*House|$)", re.I
)
AGE_SEG = re.compile(
    r"Age\s*[=:?>+,.]*\s*(\d{1,3})\s*(?:Gender|Gander|Cender)\s*[=:}>+,.)\]]*\s*(\w+)",
    re.I,
)
NAME_LINE = re.compile(NAME_MARK + r"\s*[=:?>.\])|]", re.I)
REL_LINE = re.compile(r"(?:Husbands?|Fath[ae]rs?)\s*Name", re.I)
HOUSE_LINE = re.compile(r"House\s+Number", re.I)
AGE_LINE = re.compile(r"Age\s*[=:?>+,.]*\s*\d", re.I)


def clean_gender(g):
    g = (g or "").lower()
    if g.startswith("f"):
        return "Female"
    if g.startswith("m"):
        return "Male"
    return ""


def parse_block(names, rels, houses, agegens):
    """Zip the per-column captures of one printed row into records."""
    out = []
    n = min(len(names), len(agegens))
    if n == 0:
        return out
    for i in range(n):
        name = names[i] if i < len(names) else ""
        rel = rels[i] if i < len(rels) else ("", "")
        house = houses[i] if i < len(houses) else ""
        age, gender = agegens[i]
        name = " ".join(name.replace("*", "").split())[:35]
        if len(name) < 3 or not (18 <= int(age) <= 120):
            continue
        rel_name = " ".join(rel[1].split())[:35] if rel else ""
        out.append({
            "name": name,
            "relativeName": rel_name,
            "relation": (
                "husband" if str(rel[0]).lower().startswith("husband")
                else "father" if str(rel[0]).lower().startswith("fath")
                else ""
            ) if rel else "",
            "houseNumber": house,
            "age": int(age),
            "gender": clean_gender(gender),
        })
    return out


def parse_voters(pages_text):
    voters = []
    for text in pages_text:
        names, rels, houses, agegens = [], [], [], []
        for line in text.splitlines():
            line = line.strip()
            if not line:
                continue
            if AGE_LINE.search(line):
                agegens = AGE_SEG.findall(line)
            elif REL_LINE.search(line):
                rels = REL_SEG.findall(line)
            elif HOUSE_LINE.search(line):
                houses = HOUSE_SEG.findall(line)
            elif NAME_LINE.search(line) and "Husband" not in line and "Fath" not in line and "House" not in line:
                # new printed row starts with its Name line → flush previous
                if names and agegens:
                    voters.extend(parse_block(names, rels, houses, agegens))
                    names, rels, houses, agegens = [], [], [], []
                names = NAME_SEG.findall(line)
        if names and agegens:
            voters.extend(parse_block(names, rels, houses, agegens))
    # assign serials
    for i, v in enumerate(voters, 1):
        v["serial"] = i
        v["name"] = v["name"].title()
        v["relativeName"] = v["relativeName"].title()
    return voters


def save(booths):
    with open(OUT, "w") as f:
        json.dump({
            "source": "ECI final electoral rolls (demo-data/costituents), OCR-extracted",
            "note": "Names are OCR-extracted from scanned ECI rolls and may contain small errors. Booth coordinates are approximate.",
            "booths": booths,
        }, f, ensure_ascii=False)
    log(f"saved {len(booths)} booths, {sum(len(b['voters']) for b in booths)} voters")


def _part_from_url(url):
    m = re.search(r"-ENG-(\d+)-WI", url)
    return int(m.group(1)) if m else 0


def main():
    booths = []
    for ac_id, year, url in FILES:
        local = fetch(url)
        if not local:
            log(f"SKIP (download failed): {url}")
            continue
        log(f"processing {os.path.basename(local)} ({os.path.getsize(local) // 1024} KB)")
        try:
            doc = fitz.open(local)
        except Exception as e:
            log(f"open failed: {e}")
            continue
        n = min(doc.page_count, 60)
        texts = ocr_all(local, range(n))
        header = {}
        voters_pages = []
        for i, text in enumerate(texts):
            if i == 0:
                header = parse_header(text)
                log(f"  header: AC {header.get('acNumber')}-{header.get('acName')} part {header.get('partNo')} station: {header.get('pollingStation')!r}")
            elif "Name" in text and "Age" in text and "Polling Station Building" not in text:
                voters_pages.append(text)
        log(f"  OCR done: {n} pages, {len(voters_pages)} voter pages")
        voters = parse_voters(voters_pages)
        booth = {
            "boothId": f"{ac_id}-{(header.get('partNo') or _part_from_url(url)):03d}",
            "assemblyConstituency": ac_id,
            "acName": header.get("acName", ""),
            "stateId": "KA",
            "district": header.get("district") or "Bangalore Urban",
            "tehsil": header.get("tehsil", ""),
            "village": header.get("village", ""),
            "year": year,
            "pollingStation": header.get("pollingStation", ""),
            "totalVoters": len(voters),
            "voters": voters,
        }
        booths.append(booth)
        log(f"  extracted {len(voters)} voters")
        save(booths)
        doc.close()
    log("DONE")


if __name__ == "__main__":
    main()
