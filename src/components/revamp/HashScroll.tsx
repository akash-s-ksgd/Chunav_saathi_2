'use client';

import { useEffect } from 'react';

/* Next.js App Router does not scroll to #anchors when you navigate
 * from another route (e.g. the menu on /assistant linking to /#states).
 * This component waits for the home page to mount and then scrolls
 * to the requested section. */
export function HashScroll() {
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || hash.length < 2) return;
    const id = hash.slice(1).replace(/[^a-zA-Z0-9_-]/g, '');
    if (!id) return;
    const t = setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 150);
    return () => clearTimeout(t);
  }, []);
  return null;
}
