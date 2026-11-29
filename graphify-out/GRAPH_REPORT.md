# Graph Report - Chunav_saathi_2  (2026-11-05)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 725 nodes · 1727 edges · 41 communities (31 shown, 10 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 13 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2235ea39`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- voter-segments.ts
- run-tests.ts
- next
- getAdminFirestore
- SiteChrome.tsx
- app/page.tsx
- AuthModal.tsx
- AnalyticsDashboard.tsx
- data.ts
- package.json
- ElectionList.tsx
- layout.tsx
- compilerOptions
- index.ts
- dependencies
- react
- news/route.ts
- Badge
- ProfileEditor.tsx
- AdminDashboard.tsx
- auth-context.tsx
- generate-voter-segments.ts
- seed-demo.ts
- scripts
- BoothSearch.tsx
- tokens.ts
- test-chat.ts
- eslint.config.mjs
- ComplaintCategory
- fast-xml-parser
- register/page.tsx
- Card.tsx
- recharts@^3.10.1

## God Nodes (most connected - your core abstractions)
1. `react` - 52 edges
2. `next` - 48 edges
3. `Button` - 33 edges
4. `main()` - 30 edges
5. `getAdminFirestore()` - 27 edges
6. `states` - 27 edges
7. `requireUser()` - 25 edges
8. `lucide-react` - 25 edges
9. `State` - 21 edges
10. `Badge()` - 21 edges

## Surprising Connections (you probably didn't know these)
- `main()` --calls--> `daysUntil()`  [EXTRACTED]
  scripts/run-tests.ts → src/lib/data.ts
- `main()` --calls--> `getElectionsWithStatus()`  [EXTRACTED]
  scripts/run-tests.ts → src/lib/data.ts
- `main()` --calls--> `getSegmentBreakdown()`  [EXTRACTED]
  scripts/run-tests.ts → src/lib/voter-segments.ts
- `main()` --calls--> `getSegmentQuantileClasses()`  [EXTRACTED]
  scripts/run-tests.ts → src/lib/voter-segments.ts
- `main()` --calls--> `getStateSegmentMetrics()`  [EXTRACTED]
  scripts/run-tests.ts → src/lib/voter-segments.ts

## Import Cycles
- None detected.

## Communities (41 total, 10 thin omitted)

### Community 0 - "voter-segments.ts"
Cohesion: 0.05
Nodes (67): lucide-react, getReferenceContext(), MapPage(), mapViews, metadata, StatePage(), chartDimensions, quoteCsv() (+59 more)

### Community 1 - "run-tests.ts"
Cohesion: 0.05
Nodes (50): assert(), main(), GET(), ChatMessage, ComplaintAggregateCategory, ComplaintAggregateStatus, complaintCategories, complaintStatuses (+42 more)

### Community 2 - "next"
Cohesion: 0.06
Nodes (35): nextConfig, next, AboutPage(), metadata, sources, AdminPage(), metadata, BoothsPage() (+27 more)

### Community 3 - "getAdminFirestore"
Cohesion: 0.11
Nodes (39): envPath, main(), PATCH(), statuses, GET(), categories, GET(), isDate() (+31 more)

### Community 4 - "SiteChrome.tsx"
Cohesion: 0.11
Nodes (22): AppTemplate(), ChatExperience, ChatWidget(), navigation, OnboardingTracker(), SignInLink(), SiteChrome(), SiteChromeContent() (+14 more)

### Community 5 - "app/page.tsx"
Cohesion: 0.10
Nodes (15): ElectionsLoading(), HomeLoading(), LoginLoading(), MapLoading(), actionLinks, featureLinks, HomePage(), mapViews (+7 more)

### Community 6 - "AuthModal.tsx"
Cohesion: 0.12
Nodes (17): LoginPage(), metadata, safeReturnTo(), AuthModal(), AuthModalProps, AuthView, AuthMode, AuthPageForm() (+9 more)

### Community 7 - "AnalyticsDashboard.tsx"
Cohesion: 0.11
Nodes (13): AnalyticsPage(), metadata, SearchParams, single(), AnalyticsDashboard(), exportCsv(), AnalyticsFilterAction, analyticsFilterReducer() (+5 more)

### Community 8 - "data.ts"
Cohesion: 0.14
Nodes (12): statuses, complaintCategories, ComplaintInput, elections, getElectionsByStatus(), hasValidElectionWindow(), indiaGeoJson, parties (+4 more)

### Community 9 - "package.json"
Cohesion: 0.15
Nodes (18): devDependencies, tsx@^4.23.15, @types/d3-geo@^3.1.1, @types/node@^20, @types/react@^19, @types/react-dom@^19, @types/uuid@^10.0.0, typescript@^5 (+10 more)

### Community 10 - "ElectionList.tsx"
Cohesion: 0.17
Nodes (14): ElectionsPage(), first(), metadata, ElectionCard(), ElectionFilterAction, electionFilterReducer(), ElectionFilters, ElectionList() (+6 more)

### Community 11 - "layout.tsx"
Cohesion: 0.13
Nodes (14): inter, metadata, notoDevanagari, notoKannada, RootLayout(), viewport, ToastContext, ToastContextType (+6 more)

### Community 12 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 13 - "index.ts"
Cohesion: 0.16
Nodes (15): categories, ComplaintFormAction, ComplaintFormProps, ComplaintFormState, ElectionListProps, TooltipData, NewsFeedProps, ALLIANCE_COLORS (+7 more)

### Community 14 - "dependencies"
Cohesion: 0.12
Nodes (17): dependencies, d3-geo@^3.1.1, firebase@^13.2.0, firebase-admin@^14.5.0, groq-sdk@^1.6.0, lucide-react@^1.66.0, next@16.4.4, react@19.3.0 (+9 more)

### Community 15 - "react"
Cohesion: 0.25
Nodes (9): react, ElectionsError(), HomeError(), LoginError(), MapError(), RegisterError(), StateError(), Button (+1 more)

### Community 16 - "news/route.ts"
Cohesion: 0.24
Nodes (15): fetchNewsApi(), fetchRssNews(), GET(), jsonResponse(), newsCache, NewsCacheEntry, readTextLimited(), NewsResponse (+7 more)

### Community 17 - "Badge"
Cohesion: 0.18
Nodes (7): ComplaintDetails(), ComplaintForm(), complaintFormReducer(), ComplaintList(), ComplaintResponse, Badge(), BadgeProps

### Community 18 - "ProfileEditor.tsx"
Cohesion: 0.29
Nodes (12): firebaseErrorCode(), friendlyError(), languages, ProfileEditor(), ProfileFields(), clearPhoneVerifier(), confirmPhoneCode(), deleteAfterReauthentication() (+4 more)

### Community 19 - "AdminDashboard.tsx"
Cohesion: 0.18
Nodes (8): AdminDashboard(), AuditEntry, categories, DashboardData, Filters, label(), statuses, updateQuery()

### Community 20 - "auth-context.tsx"
Cohesion: 0.24
Nodes (9): firebase, AuthContext, AuthContextType, app, auth, firebaseConfig, googleProvider, ProfileUpdateInput (+1 more)

### Community 21 - "generate-voter-segments.ts"
Cohesion: 0.20
Nodes (10): ageBands, areaTypes, createRandom(), DimensionCell, distribute(), genders, incomeBands, LanguageMap (+2 more)

### Community 22 - "seed-demo.ts"
Cohesion: 0.22
Nodes (8): CATEGORIES, COMPLAINT_TEMPLATES, DISTRICTS, envPath, generateBooths(), generateComplaints(), main(), STATES

### Community 23 - "scripts"
Cohesion: 0.20
Nodes (10): scripts, build, dev, lint, make-admin, seed:demo, segments:generate, start (+2 more)

### Community 24 - "BoothSearch.tsx"
Cohesion: 0.29
Nodes (4): BoothRecord, BoothResponse, BoothSearch(), updateQuery()

### Community 25 - "tokens.ts"
Cohesion: 0.25
Nodes (7): breakpoints, colors, motion, radius, shadows, spacing, typography

### Community 26 - "test-chat.ts"
Cohesion: 0.43
Nodes (6): ChatEvent, ChatTestCase, isRecord(), parseChatEvent(), runChatTests(), testCases

### Community 27 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^9, eslint-config-next@16.4.4, eslint, eslint-config-next

### Community 28 - "ComplaintCategory"
Cohesion: 0.53
Nodes (6): PublicAggregateContext, AdminComplaint, AnalyticsResult, ComplaintListItem, ComplaintCategory, ComplaintStatus

### Community 37 - "fast-xml-parser"
Cohesion: 0.33
Nodes (4): d3-selection@^3.0.0, fast-xml-parser@^5.12.0, d3-selection, fast-xml-parser

### Community 38 - "register/page.tsx"
Cohesion: 0.67
Nodes (3): metadata, RegisterPage(), safeReturnTo()

## Knowledge Gaps
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `voter-segments.ts`, `run-tests.ts`, `next`, `SiteChrome.tsx`, `app/page.tsx`, `AuthModal.tsx`, `AnalyticsDashboard.tsx`, `package.json`, `ElectionList.tsx`, `layout.tsx`, `index.ts`, `dependencies`, `Badge`, `ProfileEditor.tsx`, `AdminDashboard.tsx`, `auth-context.tsx`, `BoothSearch.tsx`, `about/error.tsx`, `admin/error.tsx`, `booths/error.tsx`, `complaints/error.tsx`, `complaints/[id]/error.tsx`, `new/error.tsx`, `guide/error.tsx`, `news/error.tsx`, `Card.tsx`?**
  _High betweenness centrality (0.218) - this node is a cross-community bridge._
- **Should `voter-segments.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.052434456928838954 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `voter-segments.ts`, `run-tests.ts`, `getAdminFirestore`, `SiteChrome.tsx`, `app/page.tsx`, `AuthModal.tsx`, `AnalyticsDashboard.tsx`, `data.ts`, `package.json`, `ElectionList.tsx`, `layout.tsx`, `register/page.tsx`, `index.ts`, `dependencies`, `news/route.ts`, `Badge`, `ProfileEditor.tsx`, `AdminDashboard.tsx`?**
  _High betweenness centrality (0.200) - this node is a cross-community bridge._
- **Should `run-tests.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05136986301369863 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `voter-segments.ts` to `run-tests.ts`, `next`, `SiteChrome.tsx`, `app/page.tsx`, `AuthModal.tsx`, `AnalyticsDashboard.tsx`, `package.json`, `ElectionList.tsx`, `layout.tsx`, `dependencies`, `BoothSearch.tsx`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Should `next` be split into smaller, more focused modules?**
  _Cohesion score 0.06284153005464481 - nodes in this community are weakly interconnected._
- **Should `getAdminFirestore` be split into smaller, more focused modules?**
  _Cohesion score 0.10884353741496598 - nodes in this community are weakly interconnected._