# Build and walkthrough notes

## Automated validation

Results run locally after the route and state-management changes:

- `npm test` — **52 passed, 0 failed**.
- `npm run lint -- --max-warnings=0` — passed with no warnings.
- `npx tsc --noEmit` — passed.
- `npm run build` — passed; Next.js generated all configured pages, including the 36 state paths, and the API routes.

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

