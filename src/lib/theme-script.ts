/* ──────────────────────────────────────────────────────────────
 * Theme initialisation script — runs before hydration.
 * Inlined in <head> to prevent flash of wrong theme (Q12).
 * 
 * Priority: localStorage → system preference → light
 * ────────────────────────────────────────────────────────────── */

export const themeScript = `
(function() {
  try {
    var stored = localStorage.getItem('cs-theme-v1');
    if (stored === '"dark"' || stored === '"light"' || stored === '"system"') {
      stored = stored.slice(1, -1);
    }
    var theme = 'light';
    if (stored === 'dark' || stored === 'light') {
      theme = stored;
    } else if (stored === 'system' || !stored) {
      theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'light');
  }
})();
`;
