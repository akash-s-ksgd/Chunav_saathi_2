'use client';

import React from 'react';
import { motion } from 'framer-motion';
import styles from './Card.module.css';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hoverable?: boolean;
}

export function Card({ children, className = '', hoverable = true }: CardProps) {
  return (
    <motion.div
      className={`${styles.card} ${className}`}
      whileHover={hoverable ? { y: -5, boxShadow: 'var(--shadow-lg)' } : {}}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}
