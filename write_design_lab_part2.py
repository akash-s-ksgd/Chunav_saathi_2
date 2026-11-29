# Write DesignLab page - Part 2: Demo components and UI
content = r"""
import React from 'react';

interface DemoProps {
  fillProgress: number;
  setFillProgress: (v: number) => void;
  dividerAmplitude: number;
  setDividerAmplitude: (v: number) => void;
  orbOpen: boolean;
  setOrbOpen: (v: boolean) => void;
  orbStreaming: boolean;
  setOrbStreaming: (v: boolean) => void;
  LiquidFill: any;
  LiquidDivider: any;
  ChatOrb: any;
}

function DemoComponents({
  fillProgress,
  setFillProgress,
  dividerAmplitude,
  setDividerAmplitude,
  orbOpen,
  setOrbOpen,
  orbStreaming,
  setOrbStreaming,
  LiquidFill: LiquidFillComp,
  LiquidDivider: LiquidDividerComp,
  ChatOrb: ChatOrbComp,
}: DemoProps) {
  return {
    fill: (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 }}>
        <LiquidFillComp
          progress={65}
          size={120}
          color="var(--fluid-1)"
          background="var(--color-border)"
          layers={3}
          transitionDuration={800}
          aria-label="Demo progress indicator"
        />
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)' }}>
          Progress: 65%
        </p>
      </div>,
    divider: (
      <div style={{ width: '100%', maxWidth: 600 }}>
        <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-lg)' }}>
          <LiquidDivider
            color="var(--fluid-1)"
            thickness={3}
            amplitude={12}
            frequency={1.5}
            speed={1}
          />
        </div>
      </div>,
    orb: (
      <div style={{ position: 'relative', width: 200, height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div
          onClick={() => {}}
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 9998,
            width: 64,
            height: 64,
            borderRadius: '50%',
            border: 'none',
            background: 'var(--fluid-gradient-1)',
            boxShadow: `
              0 4px 24px -4px var(--fluid-1),
              0 0 0 2px var(--color-border),
              inset 0 1px 0 rgba(255,255,255,0.2)
            `,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: 0.95,
          }}
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--color-accent-ink)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
            />
          </svg>
        </div>,
      ),
      splash: (
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <button
            onClick={() => alert('Theme splash triggered!')}
            style={{
              padding: '10px 16px',
              borderRadius: 'var(--radius-pill)',
              border: '1px solid var(--color-border)',
              background: 'var(--color-accent)',
              color: 'var(--color-accent-ink)',
              fontSize: 'var(--text-sm)',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Trigger Splash
          </button>
        </div>
      ),
      text: (
        <h1 style={{
          fontSize: 'clamp(2.5rem, 1.1rem + 6.5vw, 5rem)',
          fontWeight: 800,
          fontFamily: 'var(--font-display)',
          background: 'var(--fluid-gradient-tricolor)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '-0.02em',
          lineHeight: 1.1,
        }}>
          Liquid Democracy
        </h1>
      ),
      transition: (
        <div style={{ position: 'relative', width: 300, height: 200, overflow: 'hidden', borderRadius: 'var(--radius-lg)' }}>
          <div style={{
            position: 'absolute',
            inset: 0,
            background: 'var(--fluid-gradient-1)',
            clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0% 100%)',
            transition: 'clip-path 600ms var(--ease-ink)',
          }} />
          <div style={{
            position: 'absolute',
            inset: 0,
            background: 'var(--fluid-gradient-2)',
            clipPath: 'polygon(0 0, 0 0, 0% 100%, 0% 100%)',
            transition: 'clip-path 600ms var(--ease-ink) 100ms',
          }} />
        </div>
      ),
    };
  }
}

export default function DesignLabContent() {
  return null;
}
"""

with open(r"d:\Chunav_saathi_2\write_demos.py", "w", encoding="utf-8") as f:
    f.write(content)

print("Demo components written")