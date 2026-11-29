# Write MotionLevelProvider.tsx
content = r"""'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';

type MotionLevel = 'off' | 'reduced' | 'full';

interface MotionLevelContextValue {
  level: MotionLevel;
  setLevel: (level: MotionLevel) => void;
  prefersReducedMotion: boolean;
  prefersContrast: boolean;
  saveData: boolean;
}

const MotionLevelContext = createContext<MotionLevelContextValue | null>(null);

interface MotionLevelProviderProps {
  children: ReactNode;
  defaultLevel?: 'off' | 'reduced' | 'full';
}

export function MotionLevelProvider({
  children,
  defaultLevel = 'full',
}: MotionLevelProviderProps) {
  const [level, setLevel] = useState<MotionLevel>(defaultLevel);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [prefersContrast, setPrefersContrast] = useState(false);
  const [saveData, setSaveData] = useState(false);

  useEffect(() => {
    // Check prefers-reduced-motion
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(motionQuery.matches);
    const motionHandler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    motionQuery.addEventListener('change', motionHandler);

    // Check prefers-contrast
    const contrastQuery = window.matchMedia('(prefers-contrast: more)');
    setPrefersContrast(contrastQuery.matches);
    const contrastHandler = (e: MediaQueryListEvent) => setPrefersContrast(e.matches);
    contrastQuery.addEventListener('change', contrastHandler);

    // Check save-data
    if ('connection' in navigator) {
      const conn = (navigator as any).connection;
      if (conn) {
        setSaveData(conn.saveData === true);
        const saveDataHandler = () => setSaveData(conn.saveData === true);
        conn.addEventListener('change', saveDataHandler);
        return () => conn.removeEventListener('change', saveDataHandler);
      }
    }

    return () => {
      motionQuery.removeEventListener('change', motionHandler);
      contrastQuery.removeEventListener('change', contrastHandler);
    };
  }, []);

  // Auto-detect quality tier
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const detectTier = () => {
      if (prefersReducedMotion) return 'off';
      if (saveData) return 'off';

      const memory = (navigator as any).deviceMemory;
      const cores = navigator.hardwareConcurrency || 2;

      if (memory && memory >= 4 && (navigator.hardwareConcurrency || 0) >= 4) {
        return 'full';
      }
      if (memory && memory >= 2 && (navigator.hardwareConcurrency || 0) >= 2) {
        return 'reduced';
      }
      return 'reduced';
    };

    const tier = detectTier();
    if (tier === 'off') setLevel('off');
    else if (tier === 'reduced' && defaultLevel === 'full') setLevel('reduced');
    else if (tier === 'full') setLevel('full');
  }, [prefersReducedMotion, saveData, defaultLevel]);

  const setLevel = useCallback((newLevel: MotionLevel) => {
    setLevel(newLevel);
    localStorage.setItem('chunav-motion-level', newLevel);
  }, []);

  // Load saved preference
  useEffect(() => {
    const saved = localStorage.getItem('chunav-motion-level') as MotionLevel | null;
    if (saved && ['off', 'reduced', 'full'].includes(saved)) {
      setLevel(saved);
    }
  }, []);

  const value = {
    level,
    setLevel,
    prefersReducedMotion,
    prefersContrast,
    saveData,
  };

  return (
    <MotionLevelContext.Provider value={value}>
      {children}
    </MotionLevelContext.Provider>
  );
}

export function useMotionLevel(): MotionLevelContextValue {
  const context = useContext(MotionLevelContext);
  if (!context) {
    throw new Error('useMotionLevel must be used within a MotionLevelProvider');
  }
  return context;
}

// Hook for checking if a specific fluid component should render
export function useFluidQuality(component: 'webgl' | 'svg' | 'css'): 'full' | 'reduced' | 'off' {
  const { level, prefersReducedMotion, saveData } = useMotionLevel();

  if (level === 'off' || prefersReducedMotion) return 'off';

  if (component === 'webgl') {
    if (level === 'full') return 'full';
    return 'off';
  }

  if (component === 'svg') {
    if (level === 'full') return 'full';
    if (level === 'reduced') return 'reduced';
    return 'off';
  }

  // CSS animations always available unless off
  if (level === 'off') return 'off';
  return level === 'full' ? 'full' : 'reduced';
}

// HOC for conditionally rendering fluid components
export function withFluidQuality<P extends object>(
  Component: React.ComponentType<P>,
  componentType: 'webgl' | 'svg' | 'css',
  fallback?: React.ComponentType<P>
) {
  return function WithFluidQuality(props: P) {
    const quality = useFluidQuality(props.componentType || componentType);

    if (quality === 'off') {
      return fallback ? <Component {...props} /> : null;
    }

    return <Component {...props} quality={quality} />;
  };
}

export default MotionLevelProvider;
"""

with open(r"d:\Chunav_saathi_2\src\components\fluid\MotionLevelProvider.tsx", "w", encoding="utf-8") as f:
    f.write(content)

print("MotionLevelProvider.tsx written successfully")