# -*- coding: utf-8 -*-
# Part 2 of tokens.css - semantic colors + motion + dark theme

tokens_part2 = """
  --color-bg: var(--color-paper);
  --color-bg-secondary: var(--color-paper-2);
  --color-bg-tertiary: var(--color-paper-3);
  --color-surface: oklch(100% 0 0);
  --color-surface-hover: oklch(97% 0.008 85);
  --color-surface-active: oklch(94% 0.012 85);
  --color-border: var(--color-rule);
  --color-border-strong: var(--color-rule-2);
  --color-text-primary: var(--color-ink);
  --color-text-secondary: var(--color-ink-2);
  --color-text-tertiary: var(--color-muted);
  --color-text-inverse: var(--color-paper);
  --color-text-on-primary: var(--color-accent-ink);
  --color-primary: var(--color-accent);
  --color-primary-hover: var(--color-accent-hover);
  --color-primary-active: var(--color-accent-active);
  --color-primary-bg: var(--color-accent-bg);
  --color-link: var(--color-accent);
  --color-link-hover: var(--color-accent-hover);
  --color-navy-light: var(--color-info);
  --color-navy-bg: var(--color-info-bg);

  --font-body: var(--font-inter, "Inter"), var(--font-devanagari, "Noto Sans Devanagari"), var(--font-kannada, "Noto Sans Kannada"), ui-sans-serif, system-ui, sans-serif;
  --font-display: "Afacad", var(--font-body);
  --font-outlier: var(--font-display);
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --tracking-display: -0.02em;

  /* ── Fluid palette (shared by all fluid components) ─────────── */
  --fluid-1: var(--color-accent);
  --fluid-2: var(--color-accent-2);
  --fluid-3: var(--color-success);
  --fluid-4: var(--color-paper);
  --fluid-5: oklch(85% 0.08 40);
  --fluid-6: oklch(45% 0.08 265);
  --fluid-7: oklch(70% 0.06 155);

  --fluid-gradient-1: linear-gradient(135deg, var(--fluid-1), var(--fluid-2));
  --fluid-gradient-2: linear-gradient(135deg, var(--fluid-2), var(--fluid-3));
  --fluid-gradient-3: linear-gradient(135deg, var(--fluid-1), var(--fluid-3));
  --fluid-gradient-tricolor: linear-gradient(135deg, var(--fluid-1), var(--fluid-4), var(--fluid-2), var(--fluid-3));

  /* ── Motion tokens ──────────────────────────────────────────── */
  --ease-ink: cubic-bezier(0.25, 0.1, 0.25, 1);
  --ease-stamp: cubic-bezier(0.4, 0, 0.2, 1);
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in: cubic-bezier(0.7, 0, 0.84, 0);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
  --ease-wave: cubic-bezier(0.4, 0, 0.6, 1);
  --ease-default: var(--ease-out);

  --dur-micro: 120ms;
  --dur-short: 200ms;
  --dur-medium: 350ms;
  --dur-long: 500ms;
  --dur-xlong: 800ms;

  --duration-fast: var(--dur-micro);
  --duration-normal: var(--dur-short);
  --duration-slow: var(--dur-long);
  --duration-xslow: var(--dur-xlong);
  --duration-press: var(--dur-micro);
  --duration-stamp: var(--dur-short);
  --duration-ripple: var(--dur-medium);
  --duration-flow: var(--dur-xlong);

  --stagger-base: 40ms;
  --stagger-tight: 20ms;

  --motion-level: 2;

  --container: 1400px;
  --gutter: 56px;
  --gap-columns: 28px;
  --section-gap-s: 112px;
  --section-gap: 136px;
  --section-gap-l: 168px;

  --z-base: 1;
  --z-raised: 10;
  --z-dropdown: 100;
  --z-sticky: 200;
  --z-sticky-nav: 300;
  --z-modal: 400;
  --z-toast: 500;
  --z-tooltip: 600;
  --z-fluid-bg: 0;
  --z-fluid-fg: 10;
  --z-cursor: 9999;

  --vt-header: header;
  --vt-logo: logo;
  --vt-main: main;
}

[data-theme="dark"] {
  --color-paper: oklch(17% 0.015 260);
  --color-paper-2: oklch(21% 0.018 260);
  --color-paper-3: oklch(26% 0.02 260);
  --color-ink: oklch(94% 0.008 85);
  --color-ink-2: oklch(78% 0.01 85);
  --color-muted: oklch(62% 0.012 85);
  --color-rule: oklch(32% 0.02 260);
  --color-rule-2: oklch(44% 0.02 260);

  --color-accent: oklch(66% 0.16 40);
  --color-accent-hover: oklch(72% 0.16 40);
  --color-accent-active: oklch(78% 0.15 40);
  --color-accent-bg: oklch(27% 0.06 40);
  --color-accent-ink: oklch(15% 0.02 260);
  --color-focus: oklch(66% 0.16 40);

  --color-accent-2: oklch(60% 0.14 265);
  --color-accent-2-hover: oklch(66% 0.14 265);
  --color-accent-2-bg: oklch(27% 0.05 265);
  --color-accent-2-ink: oklch(15% 0.02 260);

  --color-navy: oklch(72% 0.08 260);
  --color-navy-ink: oklch(15% 0.02 260);

  --color-success: oklch(66% 0.14 155);
  --color-success-bg: oklch(27% 0.06 155);
  --color-warning: oklch(74% 0.14 80);
  --color-warning-bg: oklch(29% 0.07 80);
  --color-error: oklch(66% 0.18 25);
  --color-error-bg: oklch(29% 0.07 25);
  --color-info: oklch(66% 0.12 230);
  --color-info-bg: oklch(27% 0.05 230);

  --color-skeleton: var(--color-rule);
  --color-skeleton-shine: var(--color-paper-2);
  --color-overlay: oklch(0% 0 0 / 0.7);
  --color-focus-ring: oklch(66% 0.16 40 / 0.5);

  --color-surface: oklch(20% 0.017 260);
  --color-surface-hover: oklch(24% 0.02 260);
  --color-surface-active: oklch(28% 0.02 260);

  --shadow-color: oklch(0% 0 0 / 0.4);
  --shadow-glow: 0 8px 32px -6px oklch(66% 0.16 40 / 0.35);
  --shadow-fluid: 0 0 40px -4px oklch(66% 0.16 40 / 0.4);

  /* ── Dark fluid palette ─────────────────────────────────────── */
  --fluid-1: oklch(66% 0.16 40);
  --fluid-2: oklch(60% 0.14 265);
  --fluid-3: oklch(66% 0.14 155);
  --fluid-4: oklch(17% 0.015 260);
  --fluid-5: oklch(75% 0.12 40);
  --fluid-6: oklch(55% 0.1 265);
  --fluid-7: oklch(70% 0.1 155);
}
"""

with open(r"d:\Chunav_saathi_2\update_tokens_part2.txt", "w", encoding="utf-8") as f:
    f.write(tokens_part2)

print(f"Part 2 written: {len(tokens_part2)} chars")

# Now combine and write tokens.css
with open(r"d:\Chunav_saathi_2\update_tokens_part1.txt", "r", encoding="utf-8") as f:
    part1 = f.read()
with open(r"d:\Chunav_saathi_2\update_tokens_part2.txt", "r", encoding="utf-8") as f:
    part2 = f.read()

combined = part1 + part2
with open(r"d:\Chunav_saathi_2\src\app\tokens.css", "w", encoding="utf-8") as f:
    f.write(combined)

print(f"tokens.css written: {len(combined)} chars")