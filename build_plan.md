# ChunavSaathi Build Plan

## Overview

Independent student voter-information web app for India. **Not affiliated with ECI.**

**Stack:** Next.js (App Router) + Firebase Auth + Firestore + Groq LLM + Vercel

---

## Phase 1 — Data Foundation

1. Initialize Next.js project with App Router
2. Create `demo-data/states.json`, `demo-data/parties.json`, `demo-data/elections.json` as read-only reference data
3. Build typed loaders with election status logic (`upcoming` / `ongoing` / `completed` based on `windowStart`/`windowEnd`)
4. `verifyNote` → "unverified" badge; DEMO-ONGOING → always "Demo"
5. Create `npm run seed:demo` script for ~150 complaints + ~60 booths into Firestore (all `isSample:true`)
6. Seed guard: CLI only, `ALLOW_SEED=true`, `NODE_ENV !== 'production'`, no API route, no hardcoded creds
7. **Verify:** lint, build, commit

## Phase 2 — Auth (Firebase)

1. Firebase Auth: Google sign-in, email+password with verification flow, password reset, optional phone OTP
2. Inline validation (email format, password ≥8 chars with letter+number)
3. Server-side `requireUser()` helper with firebase-admin token verification
4. Roles via custom claims (`citizen`, `admin`), set by `npm run make-admin -- <email>`
5. Firestore security rules file
6. Rate limiter for login + chat endpoints
7. **Verify:** lint, build, test 401 on unauth, commit

## Phase 3 — India Map (Main Feature)

1. Source correct GeoJSON (Survey of India boundary), document in `docs/data-sources.md`
2. d3-geo + SVG client component, no map tokens
3. Three views: Ruling Party (party colour), Alliance (NDA/INDIA/Other), Elections (status indicators)
4. Circle markers for tiny UTs, state code labels, legend
5. Tooltip (desktop hover), details panel (side/bottom sheet), keyboard accessible
6. Details panel content: state info, election status, booth count, ECI link
7. Synchronized list: Ongoing → Upcoming (countdown) → Recently completed
8. Demo-clock control (NEXT_PUBLIC_DEMO_MODE=true only)
9. **Verify:** lint, build, commit

## Phase 4 — Features

1. **Home:** hero ("Know your vote"), stats strip, AI chat, voter card, election timeline, ECI Action Hub, footer
2. **i18n:** English, Hindi, Kannada; geo-based language suggestion (Vercel header), persist choice
3. **Voter profile:** name, state, constituency (dependent), EPIC field (validate, link to ECI search)
4. **Booths:** search/filter, accessibility flag, "Sample data" badge
5. **Complaints CRUD:** create (idempotent), view, edit (pending), delete (pending); admin manages all
6. **Analytics dashboard:** filter bar, KPI cards, charts, recent table (admin), CSV export, refresh
7. **AI assistant:** Groq server route, streaming, grounded in app data, politically neutral
8. **Admin area:** complaint management, data-freshness panel
9. **Verify:** lint, build, test suite, commit

## Phase 5 — Design System

1. Design tokens (colours, spacing, radius, shadow, type scale, motion) in one file
2. Saffron + navy palette, flat surfaces, no gradients
3. `next/font` for Inter, Noto Sans Devanagari, Noto Sans Kannada
4. Reusable components: Button, Input, Card, Badge, Skeleton, EmptyState, Toast, Modal, BottomSheet
5. Mobile-first, light/dark mode with system default
6. Branding disclaimer in banner + footer
7. **Verify:** lint, build, Q1–Q15 checks, commit

## Phase 6 — Deploy, Docs & QA

1. Vercel deployment config
2. README, Data Sources page, BUILD_NOTES.md
3. Test suite (6 key tests)
4. Manual QA checklist at 360/768/1280px, light/dark, 200% zoom, throttled/offline
5. **Verify:** all tests pass, deployment works, commit

---

## Key Decisions Needed

| #   | Question             | Options                                                                                                                                                                                                   |
| --- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **GeoJSON source**   | I'll search for a correct open-licensed India GeoJSON with Survey of India boundaries. If I can't find one with correct J&K/Ladakh/AP boundaries, I'll stop and ask.                                      |
| 2   | **Demo data files**  | I need to create states.json, parties.json, elections.json with realistic Indian election data. Should I proceed with comprehensive data for all 28 states + 8 UTs?                                       |
| 3   | **Charting library** | Recharts (lightweight, React-native) vs Chart.js (canvas-based). Both work with dark mode.                                                                                                                |
| 4   | **Phase order**      | The spec says Phase 5 (Design System) after features, but building the design system first would make all UI work cleaner. Should I build the design system foundations in Phase 1 and refine in Phase 5? |

> [!IMPORTANT]
> This is a ~15,000+ line project. I'll build it incrementally, committing after each phase. Estimated: several hours of work across multiple interactions.
