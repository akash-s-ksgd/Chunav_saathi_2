# -*- coding: utf-8 -*-
# Part 1 of tokens.css - light theme + fluid palette

tokens_part1 = """/* ChunavSaathi · Design System v3.0
 * A refined civic-editorial theme.
 * Warm paper surfaces · saffron accent · deep indigo secondary
 * Display: Afacad · Body: Inter
 * Light + Dark (OKLCH) · WCAG AA contrast
 */

:root {
  --space-3xs: 2px; --space-2xs: 4px; --space-xs: 8px; --space-sm: 12px;
  --space-md: 16px; --space-lg: 24px; --space-xl: 40px; --space-2xl: 64px;
  --space-3xl: 96px; --space-4xl: 144px;
  --space-1: var(--space-xs);
  --space-2: 8px;
  --space-3: 12px;
  --space-4: var(--space-md);
  --space-5: 20px;
  --space-6: var(--space-lg);
  --space-7: 28px;
  --space-8: 32px;
  --space-9: 40px;
  --space-10: 48px;
  --space-11: 56px;
  --space-12: 64px;

  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-md: clamp(0.95rem, 0.9rem + 0.25vw, 1.125rem);
  --text-lg: clamp(1.05rem, 1rem + 0.3vw, 1.25rem);
  --text-xl: clamp(1.2rem, 1.1rem + 0.4vw, 1.5rem);
  --text-2xl: clamp(1.5rem, 1.3rem + 0.8vw, 2rem);
  --text-3xl: clamp(2rem, 1.6rem + 1.5vw, 3rem);
  --text-display-s: clamp(1.75rem, 1.4rem + 1.5vw, 3rem);
  --text-display: clamp(2.5rem, 1.1rem + 6.5vw, 7.5rem);
  --text-section: clamp(1.5rem, 1rem + 2.5vw, 2.5rem);
  --text-title: clamp(1.25rem, 1.1rem + 0.75vw, 1.75rem);
  --text-lead: clamp(1.1rem, 1rem + 0.4vw, 1.25rem);
  --text-base: var(--text-md);

  --leading-none: 1;
  --leading-tight: 1.12;
  --leading-snug: 1.3;
  --leading-normal: 1.5;
  --leading-relaxed: 1.62;
  --leading-indic: 1.7;

  --font-light: 300;
  --font-normal: 400;
  --font-medium: 500;
  --font-semibold: 600;
  --font-bold: 700;
  --font-extrabold: 800;

  --radius-none: 0;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 18px;
  --radius-xl: 24px;
  --radius-2xl: 32px;
  --radius-3xl: 40px;
  --radius-full: 999px;
  --radius-card: 18px;
  --radius-pill: 999px;
  --rule-hair: 1px;

  --color-paper: oklch(98.6% 0.005 85);
  --color-paper-2: oklch(97% 0.008 85);
  --color-paper-3: oklch(94% 0.012 85);
  --color-ink: oklch(20% 0.02 260);
  --color-ink-2: oklch(38% 0.02 260);
  --color-muted: oklch(54% 0.015 260);
  --color-rule: oklch(89% 0.01 85);
  --color-rule-2: oklch(78% 0.012 85);

  --color-accent: oklch(60% 0.16 40);
  --color-accent-hover: oklch(52% 0.16 40);
  --color-accent-active: oklch(45% 0.14 40);
  --color-accent-bg: oklch(95.5% 0.03 40);
  --color-accent-ink: oklch(99% 0.004 85);
  --color-focus: oklch(60% 0.16 40);

  --color-accent-2: oklch(48% 0.13 265);
  --color-accent-2-hover: oklch(41% 0.12 265);
  --color-accent-2-bg: oklch(96% 0.02 265);
  --color-accent-2-ink: oklch(99% 0.004 265);

  --color-navy: oklch(30% 0.06 260);
  --color-navy-ink: oklch(97% 0.01 260);

  --color-success: oklch(52% 0.13 155);
  --color-success-bg: oklch(96% 0.03 155);
  --color-warning: oklch(60% 0.14 80);
  --color-warning-bg: oklch(96.5% 0.035 80);
  --color-error: oklch(53% 0.18 25);
  --color-error-bg: oklch(96% 0.03 25);
  --color-info: oklch(52% 0.12 230);
  --color-info-bg: oklch(96% 0.025 230);

  --color-badge-demo: var(--color-warning);
  --color-badge-demo-bg: var(--color-warning-bg);
  --color-badge-unverified: var(--color-error);
  --color-badge-unverified-bg: var(--color-error-bg);
  --color-badge-sample: var(--color-muted);
  --color-badge-sample-bg: var(--color-paper-3);

  --color-skeleton: var(--color-rule);
  --color-skeleton-shine: var(--color-paper-2);
  --color-overlay: oklch(20% 0.02 260 / 0.55);
  --color-focus-ring: oklch(60% 0.16 40 / 0.45);

  --color-chart-1: var(--color-accent);
  --color-chart-2: var(--color-navy);
  --color-chart-3: var(--color-success);
  --color-chart-4: var(--color-warning);
  --color-chart-5: var(--color-info);
  --color-chart-6: var(--color-error);

  --shadow-color: oklch(24% 0.03 260 / 0.12);
  --shadow-sm: 0 1px 2px 0 var(--shadow-color);
  --shadow-md: 0 4px 12px -2px var(--shadow-color);
  --shadow-lg: 0 12px 32px -8px var(--shadow-color);
  --shadow-glow: 0 8px 28px -6px oklch(60% 0.16 40 / 0.45);
  --shadow-fluid: 0 0 40px -4px oklch(60% 0.16 40 / 0.3);
"""

with open(r"d:\Chunav_saathi_2\update_tokens_part1.txt", "w", encoding="utf-8") as f:
    f.write(tokens_part1)

print(f"Part 1 written: {len(tokens_part1)} chars")