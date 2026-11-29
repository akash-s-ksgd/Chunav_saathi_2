'use client';

import React from 'react';
import { useAuth } from '@/lib/auth-context';
import styles from './SectionHeading.module.css';

interface SectionHeadingProps {
  title: string;
  taglineHi: string;
  taglineKn?: string;
  className?: string;
}

export function SectionHeading({
  title,
  taglineHi,
  taglineKn,
  className = '',
}: SectionHeadingProps) {
  const { profile } = useAuth();
  const lang = profile?.language ?? 'hi';

  const tagline = lang === 'kn' && taglineKn ? taglineKn : taglineHi;

  return (
    <div className={`${styles.container} ${className}`}>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.tagline}>{tagline}</p>
    </div>
  );
}
