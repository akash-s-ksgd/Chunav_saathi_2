# Write ThemeSplash.tsx component
content = r"""'use client';

import React, { useEffect, useState } from 'react';
import { useTheme } from '@/lib/theme-context';

interface ThemeSplashProps {
  onComplete?: () => void;
  duration?: number;
}

export function ThemeSplash({ onComplete, duration = 600 }: ThemeSplashProps) {
  const { theme, setTheme } = useTheme();
  const [isAnimating, setIsAnimating] = useState(false);
  const [splashScale, setSplashScale] = useState(0);
  const [splashOpacity, setSplashOpacity] = useState(0);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : theme === 'light' ? 'system' : 'dark';
    setIsAnimating(true);
    setSplashScale(0);
    setSplashOpacity(1);

    // Start splash animation
    requestAnimationFrame(() => {
      setSplashScale(1);
    });

    setTimeout(() => {
      setTheme(nextTheme);
      setSplashScale(20); // Expand to cover screen
      setSplashOpacity(1);
    }, 150);

    setTimeout(() => {
      setSplashOpacity(0);
      setIsAnimating(false);
      onComplete?.();
    }, duration);
  };

  if (!isAnimating) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 9999,
        overflow: 'hidden',
      }}
      aria-hidden="true"
    >
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 0,
          height: 0,
          borderRadius: '50%',
          background: 'var(--fluid-gradient-tricolor)',
          transformOrigin: 'center',
          transition: `transform 0.4s cubic-bezier(0.25, 0.1, 0.25, 1), opacity 0.3s ease-out`,
          opacity: 1,
          mixBlendMode: 'screen',
          pointerEvents: 'none',
        }}
        aria-hidden="true"
      />
    </div>
  );
}

export function ThemeToggleWithSplash() {
  const { theme, setTheme } = useTheme();
  const [splashActive, setSplashActive] = useState(false);

  const handleThemeChange = () => {
    const nextTheme = theme === 'dark' ? 'light' : theme === 'light' ? 'system' : 'dark';
    setTheme(nextTheme);
  };

  return (
    <button
      onClick={handleThemeChange}
      aria-label={`Current theme: ${theme}. Click to cycle.`}
      className="theme-toggle"
      style={{
        position: 'relative',
        padding: '8px 12px',
        borderRadius: 'var(--radius-pill)',
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        color: 'var(--color-text-primary)',
        fontSize: 'var(--text-sm)',
        fontWeight: 500,
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        transition: 'background 200ms var(--ease-out), border-color 200ms var(--ease-out)',
      }}
      onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-surface-hover)'}
      onMouseLeave={(e) => e.currentTarget.style.background = 'var(--color-surface)'}
    >
      <span>{theme === 'system' ? '⚙' : theme === 'dark' ? '🌙' : '☀'}</span>
      <span>{theme}</span>
    </button>
  );
}

export default function ThemeSplash() {
  return null; // Wrapper component
}
"""

with open(r"d:\Chunav_saathi_2\src\components\fluid\ThemeSplash.tsx", "w", encoding="utf-8") as f:
    f.write(content)

print("ThemeSplash.tsx written successfully")