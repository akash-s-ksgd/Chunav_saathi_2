# ChunavSaathi · चुनाव साथी

A bilingual (Hindi/English) voter-information platform for India — election
calendar, an interactive India map, polling-booth finder, electoral-roll lookup,
live news and an AI assistant ("Saathi AI"), styled as a retro Indian street
poster (rust / cream / saffron palette).

> **Independent project.** Not affiliated with the Election Commission of India.
> Always verify dates and registration status on
> [voters.eci.gov.in](https://voters.eci.gov.in).

---

## Features

| Area | What it does |
| --- | --- |
| **Interactive map** | Opens on the full India map → click any state (or pick from the dropdown) → zooms into that state with its government info → click a district → zooms further and shows polling booths as dots → tap a booth to open a Google Maps route from your location |
| **Roll lookup** | Search bundled, OCR-extracted ECI final electoral rolls (Bangalore Urban sample: AC S10-152 Byatarayanapura) by voter name, relative, house number or serial |
| **Saathi AI** | `/assistant` chatbot grounded in the site's own data (states, election windows, parties, rolls) with conversation memory in your browser; works without any key via a local fallback, or plug in any OpenAI-compatible key |
| **Auth** | `/login` and `/signup` — Google Sign-In, email + password, or phone + OTP (demo-mode backend, see [Auth notes](#auth-notes-demo-mode)) |
| **News** | Google News feed (India elections) via a built-in CORS proxy |
| **Extras** | Loading splash, custom 404 / error pages, Hindi/English copy throughout |

## Tech stack

- **Next.js** (App Router) + **TypeScript**
- **Tailwind CSS v4** + **shadcn/ui** + **framer-motion** + **lucide-react**
- Data: static JSON (`src/data/revamp/`, `public/geo/`, `public/data/`)
- Optional tooling: **Prisma** (scaffolded for a future backend, not required to run)

## Prerequisites

| Tool | Version | Required? |
| --- | --- | --- |
| Node.js | ≥ 20 | Yes (or Bun below) |
| Bun | ≥ 1.1 | Alternative to Node — repo has a `bun.lock` |
| Python | ≥ 3.10 | Only for the optional data pipeline (`pip`, `shapely`, `pymupdf`, `tesseract`) |

Nothing else — there is no database to provision.

## Getting started

```bash
# 1. install dependencies (pick one)
bun install                 # or: npm install

# 2. (optional) configure env — see "Environment variables" below
cp .env.example .env.local

# 3. run the dev server
bun run dev                 # or: npm run dev
```

Open <http://localhost:3000>.

### Production build & run

The Next.js config uses `output: "standalone"`, and the `build` script already
copies `static/` and `public/` into the standalone bundle:

```bash
bun run build               # or: npm run build
bun run start               # or: node .next/standalone/server.js
```

The standalone server listens on port 3000 by default (override with
`PORT=8080 node .next/standalone/server.js`).

### Deploying to Vercel

Import the repo at [vercel.com/new](https://vercel.com/new) — zero config needed
(standalone output is ignored automatically on Vercel; no env vars are required
for the site to run).

## Environment variables

All optional — the site is fully functional without any of them.
Copy `.env.example` to `.env.local` and fill in what you need:

| Variable | Purpose | Default / fallback |
| --- | --- | --- |
| `ASSISTANT_API_KEY` | Any OpenAI-compatible API key (OpenAI, Z.ai, Groq, Together…) switches `/assistant` from the canned fallback to a real LLM | Empty → local rule-based fallback |
| `ASSISTANT_BASE_URL` | OpenAI-compatible endpoint | `https://api.openai.com/v1` |
| `ASSISTANT_MODEL` | Chat model name | `gpt-4o-mini` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | OAuth 2.0 Web-application Client ID (Google Cloud Console) — enables real Google Sign-In | Empty → labelled demo profile |
| `DATABASE_URL` | Reserved for the future Prisma backend (SQLite scaffolded) | Unused today |

Example provider combos for the assistant:

```
OpenAI:     ASSISTANT_BASE_URL=https://api.openai.com/v1        ASSISTANT_MODEL=gpt-4o-mini
Z.ai (GLM): ASSISTANT_BASE_URL=https://api.z.ai/api/paas/v4     ASSISTANT_MODEL=glm-4-flash
Groq:       ASSISTANT_BASE_URL=https://api.groq.com/openai/v1   ASSISTANT_MODEL=llama-3.3-70b-versatile
```

## Data pipeline (optional — everything is already bundled)

`public/` is committed, so you never *need* to run these. They exist for
reproducibility:

```bash
# 1. India + district boundaries from the public udit-001/india-maps-data
#    dataset (via jsDelivr): per-state district geojson, a dissolved
#    India-states layer and public/geo/summary.json
pip install shapely
python3 scripts/fetch_geo.py

# 2. ECI final electoral rolls → public/data/rolls.json
#    Downloads the sample PDFs from this repo's demo-data/costituents,
#    OCRs them with tesseract and extracts booth + voter records.
#    (~30–60 min for the full sample)
pip install pymupdf          # and: tesseract must be on PATH
python3 scripts/extract_rolls.py
```

Election reference data (states, parties, elector counts, election windows)
lives in `src/data/revamp/`. Voter names in `public/data/rolls.json` are
OCR-extracted from scanned ECI PDFs and may contain small errors; booth
coordinates are approximate.

## Auth notes (demo mode)

`src/lib/auth.ts` keeps sessions and demo accounts in `localStorage`:

- **Google** — real Google Identity Services flow once
  `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set; until then a labelled demo profile is
  used (a notice is shown in the UI).
- **Email** — sign-up → log-in round-trips locally; swap the `TODO(backend)`
  hooks in `src/lib/auth.ts` for real API calls.
- **Phone** — OTP is generated and shown in the UI (no SMS gateway yet).

## Project layout

```
src/app/                 routes: /, /assistant, /login, /signup, api/chat, api/news
src/components/revamp/   poster-styled UI sections (Hero, BentoExplore, StateExplorer, AuthCard, …)
src/components/ui/       shadcn/ui primitives
src/lib/assistant/       RAG + memory + LLM client for the chatbot
src/lib/revamp/          data access, geo loaders, booth utilities
src/data/revamp/         states / parties / electors / election windows (JSON)
public/geo/              India + district boundaries (regenerable)
public/data/rolls.json   OCR'd electoral rolls (regenerable)
scripts/                 fetch_geo.py · build_geo_summary.py · extract_rolls.py
demo-data/               sample ECI roll PDFs + segment data
prisma/                  SQLite scaffold for a future backend (not required)
```

## npm scripts

| Script | What it does |
| --- | --- |
| `dev` | Start the dev server on port 3000 |
| `build` | Production build (standalone) + copy static assets into `.next/standalone` |
| `start` | Run the standalone production server |
| `lint` | ESLint |
| `db:push` / `db:generate` / `db:migrate` / `db:reset` | Prisma helpers (future backend only) |

## Troubleshooting

- **`bun: command not found`** — use `npm install` / `npm run dev` instead.
- **Assistant replies feel canned** — no `ASSISTANT_API_KEY` is set; the local
  fallback layer is answering. Add a key to enable the real LLM.
- **Map shows no districts for a state** — `public/geo/` is missing; re-run
  `python3 scripts/fetch_geo.py`.
- **Google button signs in a "Demo user"** — expected without
  `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.

## License

For educational use. Data © respective sources (Election Commission of India,
[udit-001/india-maps-data](https://github.com/udit-001/india-maps-data));
map boundaries are approximate and not authoritative.
