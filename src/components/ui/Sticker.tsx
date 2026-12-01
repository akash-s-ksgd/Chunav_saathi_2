import React from 'react';
const styles: Record<string, string> = {};

interface StickerProps {
  children: React.ReactNode;
  variant?: 'orange' | 'marigold' | 'pink' | 'olive';
  className?: string;
}

export function Sticker({
  children,
  variant = 'orange',
  className = '',
}: StickerProps) {
  return (
    <div className={`${styles.sticker} ${styles[variant]} ${className}`}>
      {children}
    </div>
  );
}
