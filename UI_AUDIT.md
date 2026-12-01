# UI Audit & Home Page Root Cause Analysis

## Step 1 & 2 Findings
1. **Computed Styles & Rule Matches**:
   - Links ("View all headlines", "Open the assistant", "Sign in") inherit global `a` styles from `base.css` (`display: inline-flex; align-items: center; gap: 0.35em;`).
   - Headlines section and Explore card grid map correctly to CSS module classes (`.A84aua_container`, `._8aEwW_featureGrid`), but global resets (`*, *::before, *::after { margin: 0; padding: 0; }`) strip default margins/paddings.
2. **Root Cause of Layout Defects on Home Page**:
   - Global element resets in `base.css` overly flatten spacing across elements.
   - Fixed bottom elements (Chat FAB, mobile bottom nav) overlap standard document flow due to insufficient dynamic spacing variables.
   - Mixed layout containers between legacy flex wrappers and new primitives caused inconsistent horizontal gutters.

## Fix Plan
1. Introduce dynamic CSS variables for floating widgets (`--fab-height: 80px`).
2. Apply `.container`, `.section-primitive`, and `.cluster` primitives across all home page sections.
3. Fix the footer positioning and spacing to guarantee zero overlap.
