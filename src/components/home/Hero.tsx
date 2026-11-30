import React from 'react';
import styles from './Hero.module.css';

export function Hero() {
  return (
    <section className={styles.hero}>
      <div className={styles.wordmark}>
        <span className={styles.main}>चुनाव साथी</span>
        <span className={styles.tagline}>लोकतंत्र का सार</span>
      </div>
      <div className={styles.illustrations}>
        {/* Placeholder for SVG illustrations */}
        <div className={styles.illustration} aria-hidden="true" />
      </div>
      <div className={styles.scrollCue}>Scroll</div>
    </section>
  );
}
