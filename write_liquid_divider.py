# Write LiquidDivider.tsx component
content = r"""'use client';

import React, { useEffect, useRef, useState } from 'react';

interface LiquidDividerProps {
  color?: string;
  thickness?: number;
  amplitude?: number;
  frequency?: number;
  speed?: number;
  className?: string;
}

export function LiquidDivider({
  color = 'var(--fluid-1)',
  thickness = 2,
  amplitude = 12,
  frequency = 1.5,
  speed = 1,
  className = '',
}: LiquidDividerProps) {
  const [time, setTime] = useState(0);
  const rafRef = useRef<number>();

  useEffect(() => {
    const animate = (timestamp: number) => {
      setTime(timestamp * 0.001);
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current!);
  }, []);

  const points = Array.from({ length: 100 }, (_, i) => {
    const x = i / 99;
    const y = Math.sin(x * Math.PI * 4 + time * 0.5) * 0.5;
    return `${x * 100}% ${50 + y * 50}%`;
  }).join(',');

  return (
    <svg
      width="100%"
      height="24"
      viewBox="0 0 100 24"
      preserveAspectRatio="none"
      className={className}
      style={{ width: '100%', height: 24 }}
      aria-hidden="true"
    >
      <defs>
        <path id="wave-path" d={`M 0,12 C ${points} 100%,12`} />
        <linearGradient id="divider-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="var(--fluid-1)" />
          <stop offset="50%" stopColor="var(--fluid-2)" />
          <stop offset="100%" stopColor="var(--fluid-3)" />
        </linearGradient>
      </defs>
      <path
        d={`M 0,12 C ${points} 100%,12`}
        stroke="url(#divider-gradient)"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        style={{
          filter: 'url(#goo-filter)',
          transition: 'd 300ms var(--ease-wave)',
        }}
      />
      <defs>
        <filter id="goo-filter">
          <feGaussianBlur in="SourceGraphic" stdDeviation="2" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
            result="goo"
          />
          <feComposite in="SourceGraphic" in2="blur" operator="atop" />
        </filter>
      </defs>
    </svg>
  );
}

export default LiquidDivider;
"""

with open(r"d:\Chunav_saathi_2\src\components\fluid\LiquidDivider.tsx", "w", encoding="utf-8") as f:
    f.write(content)

print("LiquidDivider.tsx written successfully")