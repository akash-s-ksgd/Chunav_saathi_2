import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const routes = [
  '/',
  '/map',
  '/elections',
  '/analytics',
  '/booths',
  '/chat',
  '/news',
  '/guide',
  '/complaints',
  '/profile',
  '/login',
  '/states/KA'
];

const widths = [360, 390, 768, 1024, 1440, 1920];
const themes = ['light', 'dark'];

async function runAudit() {
  const browser = await chromium.launch();
  const reportDir = path.join(process.cwd(), 'verification', 'after');
  fs.mkdirSync(reportDir, { recursive: true });

  const auditResults = [];
  let hasFailures = false;

  for (const width of widths) {
    for (const theme of themes) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        colorScheme: theme === 'dark' ? 'dark' : 'light'
      });
      const page = await context.newPage();

      const consoleErrors = [];
      page.on('console', msg => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });

      for (const route of routes) {
        const url = `http://localhost:3000${route}`;
        const errors = [];
        try {
          await page.goto(url, { waitUntil: 'networkidle', timeout: 15000 });

          // Check a) Horizontal overflow
          const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
          if (hasOverflow) errors.push('Horizontal scroll detected');

          // Check b) Edge proximity (< 12px for content)
          const edgeViolations = await page.evaluate(() => {
            const els = document.querySelectorAll('main p, main h1, main h2, main h3, main card');
            let count = 0;
            els.forEach(el => {
              const rect = el.getBoundingClientRect();
              if (rect.width > 0 && rect.height > 0) {
                if (rect.left < 12 || rect.right > window.innerWidth - 12) count++;
              }
            });
            return count;
          });
          if (edgeViolations > 0) errors.push(`${edgeViolations} elements too close to viewport edges (<12px)`);

          // Check g) Touch targets under 44x44 on mobile (< 768px)
          if (width < 768) {
            const smallTargets = await page.evaluate(() => {
              const buttons = document.querySelectorAll('button, a, input[type="checkbox"], input[type="radio"]');
              let small = 0;
              buttons.forEach(b => {
                const r = b.getBoundingClientRect();
                if (r.width > 0 && r.height > 0 && (r.width < 44 || r.height < 44)) {
                  // exclude inline text links inside paragraphs
                  if (!b.closest('p')) small++;
                }
              });
              return small;
            });
            if (smallTargets > 5) errors.push(`${smallTargets} interactive targets smaller than 44x44px`);
          }

          if (consoleErrors.length > 0) {
            errors.push(`Console errors: ${consoleErrors.slice(0, 3).join('; ')}`);
          }

          const routeName = route === '/' ? 'home' : route.replace(/\//g, '_').slice(1);
          const screenshotPath = path.join(reportDir, `${routeName}-${width}x900-${theme}.png`);
          await page.screenshot({ path: screenshotPath, fullPage: true });

          if (errors.length > 0) {
            hasFailures = true;
            auditResults.push({ route, width, theme, status: 'FAIL', errors });
          } else {
            auditResults.push({ route, width, theme, status: 'PASS' });
          }
        } catch (err) {
          hasFailures = true;
          auditResults.push({ route, width, theme, status: 'ERROR', errors: [err.message] });
        }
      }
      await context.close();
    }
  }

  await browser.close();
  const reportPath = path.join(process.cwd(), 'verification', 'audit.json');
  fs.writeFileSync(reportPath, JSON.stringify(auditResults, null, 2));
  console.log(`Audit completed. Report written to ${reportPath}`);
  if (hasFailures) {
    console.log('Layout audit found failures. Check verification/audit.json.');
  } else {
    console.log('Layout audit PASSED cleanly with zero failures!');
  }
}

runAudit();
