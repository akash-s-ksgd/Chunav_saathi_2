# Write ChatOrb.tsx component
content = r"""'use client';

import React, { useEffect, useRef, useState } from 'react';

interface ChatOrbProps {
  isOpen: boolean;
  isStreaming: boolean;
  onToggle: () => void;
  className?: string;
}

export function ChatOrb({
  isOpen,
  isStreaming,
  onToggle,
  className = '',
}: ChatOrbProps) {
  const [hover, setHover] = useState(false);
  const [idlePhase, setIdlePhase] = useState(0);
  const rafRef = useRef<number>();

  useEffect(() => {
    const animate = (timestamp: number) => {
      setIdlePhase(timestamp * 0.001);
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current!);
  }, []);

  const pulseScale = isStreaming
    ? 1 + 0.08 * Math.sin(Date.now() * 0.008)
    : hover
    ? 1.05
    : 1 + 0.02 * Math.sin(Date.now() * 0.002);

  const orbOpacity = isStreaming ? 1 : 0.9;

  return (
    <button
      onClick={onToggle}
      aria-expanded={isOpen}
      aria-label={isOpen ? 'Close chat assistant' : 'Open chat assistant'}
      className={`chat-orb ${className}`}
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
        transition: `
          transform 200ms var(--ease-spring),
          box-shadow 200ms var(--ease-out)
        `,
        transform: `scale(${pulseScale})`,
        opacity: 0.95,
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      aria-label="Open chat assistant"
      aria-expanded={isOpen}
      aria-live="polite"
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
        style={{
          filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.1))',
          transition: 'transform 200ms var(--ease-spring)',
        }}
      >
        {/* Chat bubble */}
        <path
          d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
        />
        {/* Streaming indicator - three dots */}
        {isOpen && (
          <g style={{ opacity: 1 }}>
            <circle cx="9" cy="16" r="1.5" fill="currentColor" opacity="0.6">
              <animate
                attributeName="opacity"
                values="0.6;1;0.6"
                dur="1.2s"
                repeatCount="indefinite"
                begin="0s"
              />
            </circle>
            <circle cx="14" cy="16" r="1.5" fill="currentColor" opacity="0.6">
              <animate
                attributeName="opacity"
                values="0.6;1;0.6"
                dur="1.2s"
                repeatCount="indefinite"
                begin="0.2s"
              />
            </circle>
            <circle cx="19" cy="16" r="1.5" fill="currentColor" opacity="0.6">
              <animate
                attributeName="opacity"
                values="0.6;1;0.6"
                dur="1.2s"
                repeatCount="indefinite"
                begin="0.4s"
              />
            </circle>
          </g>
        )}
        {/* Idle pulse ring */}
        {!isOpen && (
          <circle
            cx="12"
            cy="12"
            r="9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            opacity="0.3"
            style={{
              transformOrigin: '12px 12px',
              animation: 'pulse-ring 3s ease-out infinite',
            }}
          />
        )}
      </svg>

      <style jsx>{`
        @keyframes pulse-ring {
          0% { transform: scale(0.8); opacity: 0.4; }
          50% { transform: scale(1.1); opacity: 0.1; }
          100% { transform: scale(0.8); opacity: 0.4; }
        }
      `}
    </button>
  );
}

export default function ChatOrb({
  isOpen,
  isStreaming,
  onToggle,
  className = '',
}: ChatOrbProps) {
  return <ChatOrb isOpen={isOpen} isStreaming={isStreaming} onToggle={onToggle} className={className} />;
}
"""

with open(r"d:\Chunav_saathi_2\src\components\fluid\ChatOrb.tsx", "w", encoding="utf-8") as f:
    f.write(content)

print("ChatOrb.tsx written successfully")