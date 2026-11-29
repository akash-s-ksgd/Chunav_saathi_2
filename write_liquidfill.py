# Write LiquidFill.tsx component
content = r"""'use client';

import React, { useEffect, useRef, useState } from 'react';

interface LiquidFillProps {
  progress: number;
  size?: number;
  color?: string;
  background?: string;
  speed?: number;
  layers?: number;
  transitionDuration?: number;
  'aria-label'?: string;
  className?: string;
}

export function LiquidFill({
  progress,
  size = 64,
  color = 'var(--fluid-1)',
  background = 'var(--color-border)',
  speed = 1,
  layers = 2,
  transitionDuration = 800,
  'aria-label': ariaLabel = 'Progress indicator',
  className = '',
}: LiquidFillProps) {
  const [animatedProgress, setAnimatedProgress] = useState(0);
  const prevProgressRef = useRef(progress);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedProgress(progress);
    }, 0);
    return () => clearTimeout(timer);
  }, [progress]);

  const clampedProgress = Math.max(0, Math.min(100, animatedProgress));
  const progressRatio = clampedProgress / 100;

  const gooFilterId = `goo-filter-${React.useId()}`;
  const waveFilterId = `wave-filter-${React.useId()}`;

  const waveOffset = progressRatio * Math.PI * 2;
  const layerOffsets = Array.from({ length: layers }, (_, i) => (i + 1) * Math.PI / layers);

  const svgWidth = size;
  const svgHeight = size;
  const radius = size / 2 - 2;
  const centerX = size / 2;
  const centerY = size / 2;

  const waveAmplitude = radius * 0.15;
  const waveFrequency = 2.5;

  const generateWavePath = (layerIndex: number, phaseOffset: number) => {
    const points: string[] = [];
    const steps = 60;
    const baseY = centerY + radius * (1 - progressRatio * 2);

    for (let i = 0; i <= steps; i++) {
      const angle = (i / steps) * Math.PI * 2;
      const x = centerX + radius * Math.cos(angle);
      const wave = Math.sin(angle * waveFrequency + waveOffset + layerOffsets[layerIndex] + phaseOffset) * waveAmplitude;
      const y = baseY + wave;
      points.push(`${x},${y}`);
    }

    points.push(`${centerX + radius},${size}`);
    points.push(`${centerX - radius},${size}`);

    return `M ${points.join(' L ')} Z`;
  };

  const wavePaths = layerOffsets.map((offset, i) => 
    generateWavePath(i, (i * 0.7) * Math.PI)
  );

  if (progress === 0) {
    return (
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={ariaLabel}
        className={className}
        style={{ width: size, height: size }}
      >
        <circle
          cx={centerX}
          cy={centerY}
          r={radius}
          fill={background}
          stroke={color}
          strokeWidth="2"
          strokeDasharray="8 4"
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`${ariaLabel}: ${Math.round(clampedProgress)}%`}
      className={className}
      style={{ width: size, height: size }}
    >
      <defs>
        <filter id={gooFilterId}>
          <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
            result="goo"
          />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>

        <filter id={waveFilterId} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.02 0.01"
            numOctaves="3"
            result="turbulence"
            stitchTiles="stitch"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="turbulence"
            scale="3"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>

        <clipPath id={`clip-${React.useId()}`}>
          <circle cx={centerX} cy={centerY} r={radius} />
        </clipPath>

        <linearGradient id={`grad-${React.useId()}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={color} stopOpacity="0.95" />
          <stop offset="100%" stopColor={color} stopOpacity="0.7" />
        </linearGradient>
      </defs>

      <circle
        cx={centerX}
        cy={centerY}
        r={radius}
        fill={background}
        stroke="transparent"
      />

      <g filter={`url(#${gooFilterId})`} clipPath={`url(#clip-${React.useId()})`}>
        {wavePaths.map((path, i) => (
          <path
            key={i}
            d={path}
            fill={`url(#grad-${React.useId()})`}
            opacity={0.8 - i * 0.15}
            style={{
              transition: `d ${transitionDuration}ms var(--ease-wave)`,
              transformOrigin: `${centerX}px ${centerY}px`,
            }}
          />
        ))}
      </g>

      <circle
        cx={centerX}
        cy={centerY}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeDasharray="4 4"
        opacity={0.3}
      />
    </svg>
  );
}

export default LiquidFill;
"""

with open(r"d:\Chunav_saathi_2\src\components\fluid\LiquidFill.tsx", "w", encoding="utf-8") as f:
    f.write(content)

print("LiquidFill.tsx written successfully")