# Page and URL state

Reference data (states, parties, elections, and generated voter-segment examples) is loaded through typed helpers in `src/lib/data.ts` and `src/lib/voter-segments.ts`. Route components validate query parameters before passing initial selections to client components.

## State ownership

| Page or feature | Owner and state choice | URL or persistence |
|---|---|---|
| Home map and headlines | `HomeExplorer` owns the selected state. `MapSection` uses that selection for the map, state details, and election timeline; `NewsFeed` uses it for state headlines. | State and map view are query-addressable. The selected state and map view are also stored with versioned localStorage keys. |
| Map (`/map`) | `MapSection` owns the selected state and view, and passes them to `MapView`, `StateDetailsPanel`, and `SynchronizedElectionsList`. A reducer owns the related synthetic-segment filters. | `view`, `state`, `age`, `income`, `language`, `area`, and `metric` are URL-synced. Map view and selected state also use versioned localStorage keys; an explicit URL value takes precedence. |
| Elections | `ElectionList` uses a reducer for the coordinated status, year, state, and text filters. Result rows and year/state lookup maps are derived during render or with `useMemo`. | `status`, `year`, `state`, and `q` are parsed by the route and updated in the current URL. |
| Analytics | `AnalyticsDashboard` uses a reducer for complaint filters and local state for request, loading, and error status. `VoterSegmentDashboard` uses a reducer for segment filters and derives charts and comparison rows with `useMemo`. | Complaint filters and synthetic-segment filters are parsed from and synchronized to the URL. |
| Headlines | `NewsFeed` owns the All India/state scope, expansion state, and the state selection when it is not controlled by `HomeExplorer`. SWR owns request caching, revalidation, and loading/error state. | On Home, state selection is controlled by `HomeExplorer`; on `/news`, the feed's selection is local to that page. |
| Chat | `ChatExperience` owns the conversation and request state. The selected state is initialized from the route query or profile; chat history is stored locally with a versioned key and EPIC-like content is excluded. | `state` provides shareable initial context; it does not change server access permissions. |
| Complaints | `ComplaintForm` uses a reducer for the draft, pending state, and friendly error state. A ref holds the idempotency key for the current draft. | Complaint identity is in the route path; private record contents are not placed in query parameters. |
| Profile and admin | Route components own transient form and queue state. `AuthContext` supplies auth, profile, role, and the profile language to the client tree. | Private profile and complaint data is fetched through verified, owner-scoped server APIs. Admin audit timestamps are server-generated. |

## Shared context and persistence

- `AuthProvider` in `src/lib/auth-context.tsx` is the Context boundary for the signed-in user and profile. The profile's `language` (`en`, `hi`, or `kn`) is the shared language preference used by chat.
- `ThemeProvider` in `src/lib/theme-context.tsx` exposes the `system`, `light`, or `dark` theme preference through `useTheme`. `src/lib/theme-script.ts` applies the stored preference before hydration to prevent a flash of the wrong theme.
- The shared footer provides the theme selector; `system` follows operating-system changes, while explicit light and dark selections are stored.
- `usePersistentState` in `src/lib/use-persistent-state.ts` provides validated, versioned localStorage state with cross-tab notifications. It is used for theme preference, map view, and selected state. Invalid stored values are ignored and storage failures are logged without exposing the stored value.
- Shareable filters live in the URL rather than being duplicated in localStorage. Query parameters are parsed and clamped at the route or API boundary; filter changes replace the current URL rather than adding a history entry for every edit.
- Server-fed headlines use SWR with the route's cached response. Other user-specific request state remains local to the page that performs the request so private records are not promoted to global client state.
- Derived values (election status, filtered rows, chart data, and counts) are computed during render or with `useMemo`, not stored as a second source of truth.

## Privacy and update rules

- Query values are parsed and clamped before use. Private profile, complaint, and analytics data stays behind verified, owner-scoped server routes.
- EPIC data is never included in URL state, map context, analytics filters, chat context, or exports.
- Voter-segment examples are deterministic synthetic aggregates, clearly labelled as illustrative synthetic data, and are not calculated from complaints or real voter records.
- Admin queue changes are sent to the admin API; the API is responsible for role checks and audit timestamps.
