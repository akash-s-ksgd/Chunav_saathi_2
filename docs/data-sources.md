# Data Sources and Attribution

ChunavSaathi is an **independent student project** developed for academic purposes and is **NOT affiliated with the Election Commission of India (ECI)** or any government authority.

---

## 1. Geospatial Data (India State Boundaries)

* **Dataset:** India States and Union Territories GeoJSON
* **Source:** [adarshbiradar/maps-geojson](https://github.com/adarshbiradar/maps-geojson) (`india.json`)
* **Boundary accuracy:** The project has not independently verified that this file conforms to Survey of India boundaries.
* **Licence:** The project attribution notes describe the licence as open-source / public-domain educational use (MIT-compatible); this has not been independently verified against the upstream repository. Check the upstream licence before reuse.
* **Processing / Transformations:**
  - Standardized feature identifiers to ISO 3166-2:IN format (e.g. `TS` for Telangana, `UK` for Uttarakhand, `OD` for Odisha).
  - Merged Dadra & Nagar Haveli with Daman & Diu into a single consolidated Union Territory feature (`DH`) reflecting the 2020 administrative merger.
  - Linked bilingual metadata (`name`, `nameHi`, `nameKn`, `type`) from reference datasets.
  - The map imports the bundled `demo-data/india-states.json` copy for D3-geo SVG rendering.

---

## 2. Reference Data (States, Parties, Elections)

* **States & Union Territories (`demo-data/states.json`):**
  - Compiled from publicly available records of state assemblies, administrative capitals, and official Chief Minister listings.
  - Links directly to official Chief Electoral Officer (CEO) / ECI state portals (`eciUrl`).
* **Political Parties (`demo-data/parties.json`):**
  - Includes major recognized national and state political parties, historical founding years, standard abbreviations, and alliance memberships (`NDA`, `INDIA`, `Other`).
  - *Disclaimer:* Colors and alliance tags are used purely for visual identification on electoral maps and do not constitute an endorsement or ranking.
  - Tamilaga Vettri Kazhagam (TVK) name, founding year, alliance, and whistle symbol are based on the [TVK reference article](https://en.wikipedia.org/wiki/Tamilaga_Vettri_Kazhagam); the party's [official website](https://tvkvijay.com/) is linked as an identity/flag reference. The dark-red map color is an approximate visual color, not an official color specification. Confirm current party registration, alliances, and election symbols with ECI before relying on them.
* **Election Windows (`demo-data/elections.json`):**
  - Historical and upcoming assembly election cycles.
  - All estimated or unannounced windows carry explicit verification notes (`verifyNote`) and are clearly flagged as *"Expected window, not yet announced by ECI"*.
  - Includes a designated `DEMO-ONGOING` entry explicitly tagged as synthetic demo data for real-time interface demonstration.

---

## 3. Sample Firestore Data (Complaints & Polling Booths)

* **Complaints:** Synthetic citizen submissions (`isSample: true`) covering accessibility, voter ID assistance, and polling station issues across states.
* **Polling Booths:** Synthetic sample polling stations (`isSample: true`) with wheelchair accessibility markers.
* **Data Guard:** Generated only via explicit CLI seeder (`npm run seed:demo`) under strict environment gating (`ALLOW_SEED=true`, non-production).
