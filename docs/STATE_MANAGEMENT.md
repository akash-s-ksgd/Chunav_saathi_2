# Page and URL state

Reference data (states, parties, and election windows) is loaded through the shared typed helpers in `src/lib/data.ts`. Interactive state is owned by the page-level client component that coordinates the related views; server pages parse and validate query parameters before passing initial values to those components.

## Page ownership

| Page | State owner | URL state |
|---|---|---|
| Home (`/`) | Home page and its map/timeline components | `view` and `state` initialize the map. |
| Map (`/map`) | `MapSection` owns the selected view and state, and coordinates the map, details panel, and election timeline. | `view` and `state`; selection changes update the URL and local storage. The floating assistant reads the selected map state from `state`. |
| Elections (`/elections`) | `ElectionList` owns status, year, state, and text filters. | `status`, `year`, `state`, and `q`; changes replace the current URL. |
| Analytics (`/analytics`) | `AnalyticsDashboard` owns complaint filters and the result/loading/error state for the matching API request. | `status`, `category`, `state`, `from`, and `to`; changes replace the current URL. Demographic filters are unavailable until verified aggregate data exists. |
| Chat (`/chat`) | `ChatExperience` owns the selected state, conversation, and request state. | `state` initializes the chat context; absent a query value, the saved profile state is used. |
| State details (`/states/[id]`) | The route id identifies the state; the page's chat action passes it as the chat `state` query parameter. | State identity is in the route path. The floating assistant uses that route's state. |
| Booth search (`/booths`) | `BoothSearch` owns text, state, and accessibility filters and the API response state. | `q`, `state`, and `accessible`; changes replace the current URL. |
| Profile and complaints | Each route/form owns its transient input state. Persisted profile and complaint records are fetched from the owner-scoped server APIs. | Complaint identity is in the route path; private record contents are not placed in query parameters. |
| Admin | The admin page owns queue filters and the loaded complaint list. Status changes are submitted to the admin API. | Admin filters are local to the page; audit timestamps are server-generated. |

## Update and privacy rules

- Query values are parsed and clamped at the page or API boundary before use.
- Filter controls update their owning component and replace the current browser URL, so the current selection can be copied or restored on reload without adding a history entry for every keystroke.
- The map additionally records its selected view and state in local storage. The URL remains the source of the initial selection when present.
- User data is not shared as global client state: profile, complaints, and analytics use verified, owner-scoped server routes. The chatbot's selected state is context only and does not change data-access permissions.
- Population-level voter segments are not calculated from complaint records; the UI explicitly states that a verified aggregate dataset is not available.

