'use client';

/* ──────────────────────────────────────────────────────────────
 * DemoClockControl.tsx — Simulation clock control for demos.
 * Visible ONLY when NEXT_PUBLIC_DEMO_MODE=true.
 * Allows simulating dates to demonstrate upcoming, ongoing, and completed elections.
 * ────────────────────────────────────────────────────────────── */

import React from 'react';
import { Clock, RotateCcw } from 'lucide-react';
import styles from './DemoClockControl.module.css';

interface DemoClockControlProps {
  currentDate: Date;
  onChangeDate: (date: Date) => void;
}

export default function DemoClockControl({
  currentDate,
  onChangeDate,
}: DemoClockControlProps) {
  // Only render if NEXT_PUBLIC_DEMO_MODE is true (Requirement 3.7)
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

  if (!isDemoMode) {
    return null;
  }

  const dateString = currentDate.toISOString().split('T')[0];
  const todayString = new Date().toISOString().split('T')[0];
  const isCustom = dateString !== todayString;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      onChangeDate(new Date(e.target.value + 'T12:00:00'));
    }
  };

  const setPreset = (isoDate: string) => {
    onChangeDate(new Date(isoDate + 'T12:00:00'));
  };

  const resetToToday = () => {
    onChangeDate(new Date());
  };

  return (
    <div className={styles.container} role="region" aria-label="Demo simulation clock control">
      <div className={styles.leftArea}>
        <Clock size={16} aria-hidden="true" />
        <span>Demo Clock Simulation Active</span>
      </div>

      <div className={styles.controlsArea}>
        <label htmlFor="demo-date-picker" style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
          Simulation Date:
        </label>
        <input
          id="demo-date-picker"
          type="date"
          className={styles.dateInput}
          value={dateString}
          onChange={handleInputChange}
          aria-label="Simulation date picker"
        />

        {/* Quick Presets */}
        <button
          type="button"
          className={`${styles.presetBtn} ${dateString === '2026-05-15' ? styles.presetBtnActive : ''}`}
          onClick={() => setPreset('2026-05-15')}
        >
          May 2026 (Assembly Ongoing)
        </button>

        <button
          type="button"
          className={`${styles.presetBtn} ${dateString === '2026-11-20' ? styles.presetBtnActive : ''}`}
          onClick={() => setPreset('2026-11-20')}
        >
          Nov 2026 (Late Cycles)
        </button>

        {isCustom && (
          <button
            type="button"
            className={styles.resetBtn}
            onClick={resetToToday}
            aria-label="Reset demo clock to real current date"
          >
            <RotateCcw size={12} />
            <span>Reset to Today</span>
          </button>
        )}
      </div>
    </div>
  );
}
