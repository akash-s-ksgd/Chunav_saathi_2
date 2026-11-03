# Firebase Authentication setup

The client uses the Firebase Web SDK (`firebase@13.2.0`). `src/lib/firebase-client.ts` reads `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` and the other `NEXT_PUBLIC_FIREBASE_*` values from the Firebase project's web-app configuration. The auth domain is the Firebase project's configured auth domain (commonly `<project-id>.firebaseapp.com`); it is not automatically the Antideploy hostname.

## Firebase Console

1. In **Authentication → Sign-in method**, enable **Google** and choose a support email.
2. In **Authentication → Settings → Authorized domains**, add `chunavsaathi.antideploy.app`. Keep `localhost` for local development. Add any custom production domain users actually visit as well.
3. In the Google provider setup, make sure the web OAuth client accepts the deployed site origin and the Firebase auth handler redirect URI:
   - JavaScript origin: `https://chunavsaathi.antideploy.app`
   - Redirect URI: `https://<NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN>/__/auth/handler`
4. In **Project settings → General → Your apps**, use the matching web app's config. Set `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` to that exact `authDomain`; do not substitute the Antideploy hostname unless it is intentionally configured as a Firebase custom auth domain.
5. If the browser API key is restricted in Google Cloud Console, allow the deployed and local HTTP referrers and the Firebase Authentication / Identity Toolkit API. Firebase web API keys are public identifiers, not server credentials; restrictions still need to permit the app's auth requests.
6. For server routes, provide the Firebase Admin service-account values as server-only environment variables (`FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, and `FIREBASE_ADMIN_PRIVATE_KEY`) or configure Application Default Credentials in the hosting environment. For a multiline private key stored as an environment value, encode line breaks as `\n`; the server converts those sequences back to newlines. Never put Admin credentials in `NEXT_PUBLIC_*` variables.

## Sign-in behavior and diagnosis

Google sign-in starts with `signInWithPopup`. It uses `signInWithRedirect` only when Firebase returns `auth/popup-blocked`; redirect completion and errors are handled after the browser returns. Firebase ID tokens are sent to `/api/profile` over the same origin and verified with Firebase Admin before the owner-scoped profile transaction creates a missing user document.

The most likely Firebase Console setting to check for `auth/unauthorized-domain` is **Authentication → Settings → Authorized domains**, with `chunavsaathi.antideploy.app` included exactly. `auth/operation-not-allowed` instead means the Google provider is not enabled. The deployed sign-in route could not be reproduced during this change because the deployed `/login` URL returned 404; the root page loaded but exposed no sign-in link.
