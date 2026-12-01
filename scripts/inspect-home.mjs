import { chromium } from 'playwright';

async function inspect() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  
  // Start server or assume it's running. Let's start it via script or expect it running.
  // Actually, we can run next start in background or use dev. The instruction says running production build npm run build && npm start.
  // Let's connect to http://localhost:3000
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

  const result = await page.evaluate(() => {
    const findElByText = (tag, text) => {
      const els = Array.from(document.querySelectorAll(tag));
      return els.find(el => el.textContent.trim().includes(text));
    };

    const targets = [
      { name: 'View all headlines', el: findElByText('a', 'View all headlines') },
      { name: 'Open the assistant', el: findElByText('a', 'Open the assistant') },
      { name: 'Sign in', el: findElByText('a, button', 'Sign in') },
      { name: 'Headlines section', el: document.querySelector('aside [class*="teaserCard"]:nth-child(2)') || document.querySelector('section:has(h2#news), aside') },
      { name: 'Explore ChunavSaathi card grid', el: document.querySelector('.featureGrid') || document.querySelector('[class*="featureGrid"]') }
    ];

    const getMatchedRules = (element) => {
      if (!element) return [];
      const matched = [];
      for (const sheet of document.styleSheets) {
        try {
          for (const rule of sheet.cssRules) {
            if (rule.type === CSSRule.STYLE_RULE && element.matches(rule.selectorText)) {
              matched.push({
                selector: rule.selectorText,
                cssText: rule.style.cssText,
                href: sheet.href || 'inline/stylesheet'
              });
            }
          }
        } catch (e) {
          // Cross-origin or inaccessible stylesheet
        }
      }
      return matched;
    };

    return targets.map(t => {
      if (!t.el) return { name: t.name, found: false };
      const cs = window.getComputedStyle(t.el);
      return {
        name: t.name,
        found: true,
        tag: t.el.tagName,
        className: t.el.className,
        display: cs.display,
        padding: cs.padding,
        margin: cs.margin,
        gap: cs.gap,
        flexDirection: cs.flexDirection,
        position: cs.position,
        matchedRules: getMatchedRules(t.el)
      };
    });
  });

  console.log(JSON.stringify(result, null, 2));
  await browser.close();
}

inspect().catch(console.error);
