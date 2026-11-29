import React from 'react';
import styles from './Marquee.module.css';

interface MarqueeProps {
  children: React.ReactNode;
  speed?: number;
  reverse?: boolean;
  pauseOnHover?: boolean;
  className?: string;
}

export function Marquee({
  children,
  speed = 30,
  reverse = false,
  pauseOnHover = true,
  className = '',
}: MarqueeProps) {
  const duration = `${speed}s`;
  const direction = reverse ? 'reverse' : 'normal';

  return (
    <div
      className={`${styles.marquee} ${className}`}
      style={{ '--duration': duration, '--direction': direction } as React.CSSProperties}
    >
      <div className={`${styles.track} ${pauseOnHover ? styles.pauseOnHover : ''}`}>
        <div className={styles.content}>{children}</div>
        <div className={styles.content} aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
}
