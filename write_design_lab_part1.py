'use client';

import React, { useState, useEffect } from 'react';
import { MotionLevelProvider, useMotionLevel, useFluidQuality } from '@/components/fluid/MotionLevelProvider';
import { LiquidFill, LiquidDivider, ThemeSplash, ChatOrb } from '@/components/fluid';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { MotionLevel } from '@/components/fluid/MotionLevelProvider';

function DesignLabContent() {
  const { level, setLevel, prefersReducedMotion, prefersContrast, saveData } = useMotionLevel();
  const webglQuality = useFluidQuality('webgl');
  const svgQuality = useFluidQuality('svg');
  const cssQuality = useFluidQuality('css');

  const [activeDemo, setActiveDemo] = useState<'fill' | 'divider' | 'orb' | 'splash' | 'text' | 'transition'>('fill');
  const [fillProgress, setFillProgress] = useState(65);
  const [dividerAmplitude, setDividerAmplitude] = useState(12);
  const [orbOpen, setOrbOpen] = useState(false);
  const [orbStreaming, setOrbStreaming] = useState(false);

  return <DesignLabBody
    level={level}
    setLevel={setLevel}
    prefersReducedMotion={prefersReducedMotion}
    prefersContrast={prefersContrast}
    saveData={saveData}
    webglQuality={webglQuality}
    svgQuality={svgQuality}
    cssQuality={cssQuality}
    activeDemo={activeDemo}
    setActiveDemo={setActiveDemo}
    fillProgress={fillProgress}
    setFillProgress={setFillProgress}
    dividerAmplitude={dividerAmplitude}
    setDividerAmplitude={setDividerAmplitude}
    orbOpen={orbOpen}
    setOrbOpen={setOrbOpen}
    orbStreaming={orbStreaming}
    setOrbStreaming={setOrbStreaming}
  />;
