# UI Audit & Layout Foundation Analysis

## Root Cause Analysis

### 1. No Page Gutters & Clipped Logo
- **Cause**: The root layout and `page.module.css` do not enforce a consistent global container with safe `padding-inline` margins (`clamp(16px, 4vw, 48px)`). The fixed header uses absolute positioning without proper box-sizing or container padding, causing the left logo/brand to touch or clip the viewport edge.

### 2. Lost Card / Container Styling
- **Cause**: During the transition, several component CSS modules (`HomeExplorer`, `NewsFeed`, etc.) reference classes that were either omitted or overridden by global reset rules in `base.css` and `globals.css`.

### 3. Icon + Label + Arrow Stacking
- **Cause**: Action links and buttons lack an explicit `display: inline-flex; align-items: center; gap: var(--space-xs);` flex-row container, resulting in block/column stacking.

### 4. Footer Overlapping Content
- **Cause**: Insufficient bottom padding on `.page` and lack of a structured grid/stack layout spacing scale means elements overflow into the footer or get overlapped by sticky bottom navigation / FABs.

### 5. Translucent Header & Floating Ask AI (FAB) Cover
- **Cause**: The header background uses low-opacity transparency without an opaque fallback, and the chat widget FAB is fixed with high z-index (`z-index: 9999` or similar) without reserving bottom padding (`padding-bottom: 80px`) on the page wrapper.

### 6. Nested Scroll Containers
- **Cause**: Panels like state details and news feeds use `overflow-y: auto` without bounded heights inside flex containers, trapping scroll events.

### 7. Map & UT Rendering Issues
- **Cause**: SVG map dimensions are hardcoded or lack proper viewBox scaling (`preserveAspectRatio`), while small UTs (Lakshadweep, Andaman) are rendered as raw geographic polygons rather than tappable badge markers/insets.

### 8. Inconsistent Heading Alignment
- **Cause**: Mixed text alignment (`text-align: center` vs left) across section headings and page headers.

---

## Fix Plan (Step 2 - Step 5)
1. **Layout Primitives**: Implement strict `Container`, `Section`, `Stack`, `Cluster`, and `Grid` classes in `base.css` and `globals.css`.
2. **Global Gutter & Header**: Enforce `padding-inline: clamp(16px, 4vw, 48px)` on all layout wrappers. Make header opaque with solid background color + subtle blur.
3. **Interactive Targets & Flex Buttons**: Fix all buttons and links to enforce inline-flex row alignment.
4. **FAB Clearance**: Add bottom padding (`padding-bottom: 100px`) to `.page` so the chat widget never covers content.
5. **Automated Audit Script (`scripts/layout-audit.mjs`)**: Build a Playwright test suite to check for horizontal overflow, edge proximity, overlapping boxes, footer overlap, nested scroll traps, text clipping, and touch target sizes.
