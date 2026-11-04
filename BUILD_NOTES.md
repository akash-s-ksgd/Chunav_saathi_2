# Build and walkthrough notes

## Automated validation

Latest results after the Phase D segment implementation:

- `npm test` — **77 passed, 0 failed**.
- `npm run lint -- --max-warnings=0` — passed with no warnings.
- `npx tsc --noEmit` — passed.
- `npm run build` — passed; Next.js generated all configured pages, including the 36 state paths, and the API routes.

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
- **503:** `/api/news` because no news provider is configured; `/api/booths` because Firebase Admin is not configured in this environment. The booth endpoint now reports unavailability instead of waiting on an unconfigured Firestore request.
- **404:** `/not-a-route`.

These are route and access-control smoke checks, not an interactive user walkthrough.

## Not verified here

This checkout has no `.env.local` and no Firebase Admin or Groq runtime credentials. As a result, the following flows were **not** run and are not claimed as working end-to-end:

- Creating a Firebase account, verifying email, signing in with Google, or resetting a password.
- Saving a profile/EPIC to Firestore; creating, editing, or deleting a complaint; or confirming admin status changes across accounts.
- Receiving a live assistant response from Groq, searching configured booth sample records, or retrieving provider-backed headlines.
- A live Antideploy deployment.

Use the documented environment setup and real provider configuration before running those walkthroughs. No real voter, booth, or news data is fabricated to fill missing provider data.
