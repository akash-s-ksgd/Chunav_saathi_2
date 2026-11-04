# Build and walkthrough notes

## Automated validation

Latest results after the Phase F chatbot implementation:

- `npm test` — **86 passed, 0 failed**.
- `npm run lint -- --max-warnings=0` — passed with no warnings.
- `npx tsc --noEmit` — passed.
- `npm run build` — passed; Next.js generated all configured pages, including the 36 state paths, and the API routes.

## Phase F: grounded AI chatbot

- Added curated Form 6, Form 8, electoral-roll/polling-station, and polling-day ID guidance in `knowledge/voter-services.md`, each with an official ECI source link. The server includes matching guidance in the prompt and streams matching source chips before answer text.
- The chat request validates English/Hindi/Kannada language selection; responses are prompted to use that language. The system prompt includes date-derived election statuses, selected synthetic voter-segment aggregates, selected-state context, and bounded Firestore booth/complaint aggregates. Aggregate queries select only sample/status/category fields, never descriptions, addresses, user IDs, or EPIC data; sample records are identified as synthetic. Aggregate results cache for five minutes in process and can fall back to stale data if Firestore refresh fails.
- Added versioned, per-account local chat history with EPIC-like content excluded, a clear/new-chat action, copy and local thumbs feedback, data-source chips, and reduced-motion/keyboard-responsive styling. No chat history is sent to a storage API.
- Added `npm run test:chat` with five runtime cases: Form 6 process, election status, synthetic segment, unknown data, and EPIC-like input. It requires `CHAT_TEST_ID_TOKEN` for a verified Firebase account and a configured Groq key for the four answer checks. This environment has no such token, so the script reported all five live checks skipped; no live assistant answer is claimed as verified.
- Unit tests cover curated official source matching and unknown process fallback. An unauthenticated POST to `/api/chat` returned HTTP 401. Production build, type-check, tests, and lint passed.

## Phase E: latest election headlines

- Added a server-side public Google News RSS integration, with optional NewsAPI.org support when the server-only `NEWS_API_KEY` is configured. The route validates state codes, bounds RSS response size, applies a 7-second timeout, normalizes and deduplicates results, caps output at 15, caches per region for about 10 minutes, and serves the last successful cache entry if a refresh fails.
- The client displays only headline title, source, publication time, and link, with All India/Selected state controls, relative times, loading/error/empty states, retry, and the required non-endorsement disclaimer. Headlines are not ranked by party or sentiment.
- Browser smoke check on `/news`: confirmed 15 All India results and switched to Karnataka; confirmed the Selected state tab and 15 state results rendered. External headlines opened with `noopener noreferrer`. This verifies the live public RSS path at the time of the check, not NewsAPI credentials or production deployment.
- Invalid state `ZZ` returned HTTP 400 with a friendly validation message. Mobile collapse behavior, 360px/768px/1280px layouts, offline behavior, and stale-cache failure simulation were not tested for this phase.
- Unit tests cover RSS parsing, title deduplication (newest retained), sorting, HTTP(S)-only links, malformed XML rejection, and the 15-item cap. No NewsAPI key is committed or logged.
- Production build initially identified that an explicit route `runtime` config conflicts with this repository's Next.js Cache Components setting; removed the unnecessary declaration and reran the build successfully.

## Phase D: synthetic voter segments

- Added a seeded generator and committed output for 36 state/UT demo aggregates. Counts are synthetic and are labelled in the map, state panel, analytics, CSV output, and assistant context. No caste, religion, community, or voting-preference dimensions are present.
- Added map segment filters and a five-bin quantile view, state comparison charts/table, filtered CSV export, and URL-synced filters. The assistant request carries the current segment filters and receives only synthetic aggregates for that selection.
- `npm run segments:generate` was run twice; the generated file SHA-256 was identical both times.
- Local browser check on `/map?view=voter-segments`: changed age, language, and metric filters; verified URL updates, the synthetic-data notice, state accessibility label, and selected-state details. Local browser check on `/analytics`: verified filters initialize from and update the URL and all 36 comparison rows render.
- A server/client number-format hydration mismatch was found during the browser check and fixed with a fixed `en-IN` locale. Map centroids were rounded to avoid a separate floating-point hydration mismatch. Reload checks showed no remaining hydration error on those pages.
- At a 360px viewport, the map had no horizontal page overflow and the selected state-code label measured 16 CSS px. This was not a Lighthouse run. 768px/1280px, light/dark, 200% text scaling, offline behavior, and assistive-technology testing were not verified in this phase.

## Production-server smoke checks

Ran against the local production build on port 3001:

- **200:** `/`, `/map`, `/elections`, `/analytics`, `/chat`, `/about`, `/news`, `/booths`, `/guide`, `/login`, `/register`, and `/states/KA`.
- **Protected-page behavior:** `/profile`, `/complaints`, `/complaints/new`, and `/admin` returned their server-rendered login redirect marker. The HTTP status was 200 because the redirect is streamed with the protected page.
- **401:** unsigned GET requests to `/api/profile`, `/api/complaints`, `/api/analytics`, and `/api/admin/complaints`, and an unsigned POST to `/api/chat`.
- **503:** `/api/booths` because Firebase Admin is not configured in this environment. The booth endpoint now reports unavailability instead of waiting on an unconfigured Firestore request.
- **404:** `/not-a-route`.

These are route and access-control smoke checks, not an interactive user walkthrough.

## Not verified here

This checkout has no `.env.local` and no Firebase Admin or Groq runtime credentials. As a result, the following flows were **not** run and are not claimed as working end-to-end:

- Creating a Firebase account, verifying email, signing in with Google, or resetting a password.
- Saving a profile/EPIC to Firestore; creating, editing, or deleting a complaint; or confirming admin status changes across accounts.
- Receiving a live assistant response from Groq, searching configured booth sample records, using NewsAPI.org credentials, simulating a stale-cache provider failure, or deploying live to Antideploy.
- Authenticated chat streaming, Hindi/Kannada model responses, local-history behavior in a signed-in browser, and Firestore-backed complaint/booth aggregates remain unverified without Firebase/Groq credentials.
- A live Antideploy deployment.

Use the documented environment setup and real provider configuration before running those walkthroughs. No real voter, booth, or news data is fabricated to fill missing provider data.

## Phase G: navigation, home layout, and responsive refinement

- Added Booths to shared navigation, made nested routes (including state pages) activate their parent navigation item, and replaced the mobile header strip with a fixed, horizontally scrollable bottom navigation. Touch targets are at least 44 CSS px; safe-area padding and assistant-widget offsets keep controls clear of the mobile navigation.
- Reworked the home page into a map/timeline plus assistant/headlines layout on wide screens. The chat teaser and a three-item headlines preview are visible together with the map at desktop width. Compact headlines can be collapsed, have a bounded internal scroll region, and defer their RSS request until near the viewport. The full headlines page continues to load the feed directly.
- Lazy-loaded the floating chat experience until the assistant is opened. Devanagari and Kannada font files are no longer preloaded on English-first pages; they remain available when those scripts are rendered. Updated the touched accents to use light/dark theme tokens.
- Browser responsive smoke checks on the home page: at 360px and 768px the mobile bar rendered with 56px-high links and the document did not overflow horizontally; at 1280px the desktop navigation rendered with 44px-high links. The 1280px layout showed the map, chat teaser, and beginning of the headlines feed above the fold. Booths opened at `/booths` with Booths active, and `/states/KA` activated Map.
- At 360px, simulated 200% root text sizing and restored the dark preference from the existing `cs-theme-v1` setting; the page had no horizontal overflow and used the dark background token. The assistant widget lazy-loaded and showed the expected signed-out prompt.
- Mobile Lighthouse audit on the local production build (`http://127.0.0.1:3001/`, Lighthouse 13.6.0; accessibility and performance categories): **Accessibility 97**, **Performance 70**, FCP 4.9s, LCP 4.9s, TBT 0ms, CLS 0. The accessibility target (95) passed; the performance target (85) did not. The run still loaded Firebase/Google auth scripts on the home page. Scores varied across repeat local runs (performance 65–70); this is not a deployed-domain measurement.
- `npm test` — 86 passed; lint, TypeScript, and production build passed after these changes. Offline behavior, a real double-submit flow, and the credential-dependent new-user walkthrough were not run in this phase.

## Phase H: state ownership and persistence

- Added the validated `usePersistentState` hook with versioned keys and cross-tab notifications. Map view and selected state restore when a URL does not specify them; explicit `view`/`state` query values take precedence. The Home explorer owns the selected state shared by map details, the election timeline, and state headlines.
- Added a theme Context and footer selector for system, light, and dark preferences. The pre-hydration theme script supports both legacy raw values and the hook's JSON string format. The existing auth Context continues to provide profile language.
- Consolidated election filters, analytics filters, synthetic segment filters, and complaint form draft/submission state under reducers. Added state-ownership and privacy notes in `docs/STATE_MANAGEMENT.md`.
- Browser checks on the local app: an explicit `state=WB` query overrode the saved state; choosing Kerala in the Home headlines selector updated the map selection and URL to `state=KL`; selecting dark mode wrote `"dark"`, applied the dark theme, and restored it after reload. The Home check reported no horizontal document overflow at the browser's current viewport.
- `npm test` — 86 passed; `npm run lint -- --max-warnings=0`, `npx tsc --noEmit`, and `npm run build` passed. One concurrent type-check overlapped a Next build and failed while `.next/types/routes` was being regenerated; the standalone type-check after the build passed.
- This phase did not repeat the full 360px/768px/1280px, 200% zoom, offline, double-submit, or authenticated new-user walkthroughs. Firebase/Groq credentials remain unavailable; the Phase G Lighthouse performance target remains unmet.
