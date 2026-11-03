/* ──────────────────────────────────────────────────────────────
 * Design Tokens — single source of truth for all visual values.
 * Saffron & Navy palette, flat surfaces, no gradients.
 * 
 * Usage: import in CSS via custom properties set in globals.css.
 * These TypeScript constants are for JS-land reference (charts, etc).
 * ────────────────────────────────────────────────────────────── */

export const colors = {
  /* ── Brand ──────────────────────────────────────────────── */
  saffron: {
    50: '#FFF7ED',
    100: '#FFEDD5',
    200: '#FED7AA',
    300: '#FDBA74',
    400: '#FB923C',
    500: '#F97316', // primary saffron
    600: '#EA580C',
    700: '#C2410C',
    800: '#9A3412',
    900: '#7C2D12',
  },
  navy: {
    50: '#EFF6FF',
    100: '#DBEAFE',
    200: '#BFDBFE',
    300: '#93C5FD',
    400: '#60A5FA',
    500: '#3B82F6',
    600: '#2563EB',
    700: '#1D4ED8',
    800: '#1E3A5F', // primary navy
    900: '#0F172A',
    950: '#020617',
  },

  /* ── Semantic ───────────────────────────────────────────── */
  primary: '#F97316', // saffron-500
  primaryHover: '#EA580C', // saffron-600
  primaryActive: '#C2410C', // saffron-700

  /* ── Neutrals ───────────────────────────────────────────── */
  neutral: {
    0: '#FFFFFF',
    50: '#F9FAFB',
    100: '#F3F4F6',
    200: '#E5E7EB',
    300: '#D1D5DB',
    400: '#9CA3AF',
    500: '#6B7280',
    600: '#4B5563',
    700: '#374151',
    800: '#1F2937',
    900: '#111827',
    950: '#030712',
  },

  /* ── Status ─────────────────────────────────────────────── */
  success: '#059669',
  successBg: '#ECFDF5',
  warning: '#D97706',
  warningBg: '#FFFBEB',
  error: '#DC2626',
  errorBg: '#FEF2F2',
  info: '#2563EB',
  infoBg: '#EFF6FF',

  /* ── Alliance (for map identification only) ─────────────── */
  alliance: {
    NDA: '#FF6B00',
    INDIA: '#0072B1',
    Other: '#6B7280',
  },
} as const;

/* ── Spacing (4px base) ──────────────────────────────────── */
export const spacing = {
  0: '0',
  1: '0.25rem', // 4px
  2: '0.5rem', // 8px
  3: '0.75rem', // 12px
  4: '1rem', // 16px
  5: '1.25rem', // 20px
  6: '1.5rem', // 24px
  8: '2rem', // 32px
  10: '2.5rem', // 40px
  12: '3rem', // 48px
  16: '4rem', // 64px
} as const;

/* ── Border radius ───────────────────────────────────────── */
export const radius = {
  none: '0',
  sm: '0.25rem', // 4px
  md: '0.5rem', // 8px
  lg: '0.75rem', // 12px
  full: '9999px',
} as const;

/* ── Shadows (flat, subtle) ──────────────────────────────── */
export const shadows = {
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
  md: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)',
  lg: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
} as const;

/* ── Typography ──────────────────────────────────────────── */
export const typography = {
  fontFamily: {
    sans: "'Inter', 'Noto Sans Devanagari', 'Noto Sans Kannada', system-ui, sans-serif",
  },
  fontSize: {
    xs: '0.75rem', // 12px — captions and labels minimum
    sm: '0.875rem', // 14px — secondary text minimum
    base: '1rem', // 16px — body text minimum
    lg: '1.125rem', // 18px
    xl: '1.25rem', // 20px
    '2xl': '1.5rem', // 24px
    '3xl': '1.875rem', // 30px
    '4xl': '2.25rem', // 36px
  },
  lineHeight: {
    tight: '1.25',
    normal: '1.5',
    relaxed: '1.625',
  },
  fontWeight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
} as const;

/* ── Motion ──────────────────────────────────────────────── */
export const motion = {
  fast: '100ms',
  normal: '150ms',
  slow: '250ms',
  easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
} as const;

/* ── Breakpoints ─────────────────────────────────────────── */
export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
} as const;
