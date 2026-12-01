import { chromium, webkit } from 'playwright';
import fs from 'fs';
import path from 'path';

const routes = ['/'];
const widths = [1440, 390];
const themes = ['light', 'dark'];

async function runAudit() {
  const browsers = { chromium, webkit };
  const reportDir = path.join(process.cwd(), 'verification', 'audit');
  fs.mkdirSync(reportDir, { recursive: true });

  const auditResults = [];
  let hasFailures = false;

  for (const browserName of Object.keys(browsers)) {
    const browserType = browsers[browserName];
    const browser = await browserType.launch();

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
          const url = 'http://localhost:3000' + route;
          const errors = [];
          try {
            await page.goto(url, { waitUntil: 'networkidle', timeout: 15000 });

            const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
            if (hasOverflow) errors.push('Horizontal scroll detected');

            const edgeViolations = await page.evaluate(() => {
              const els = document.querySelectorAll('main p, main h1, main h2, main h3, main div.container');
              let count = 0;
              els.forEach(el => {
                const rect = el.getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0 && rect.width < window.innerWidth - 25) {
                  if (rect.left < 12 || rect.right > window.innerWidth - 12) count++;
                }
              });
              return count;
            });
            if (edgeViolations > 0) errors.push(edgeViolations + ' elements too close to viewport edges (<12px)');

            const nestedScrolls = await page.evaluate(() => {
              const scrollableElements = Array.from(document.querySelectorAll('*'));
              let nestedCount = 0;
              scrollableElements.forEach(el => {
                const cs = window.getComputedStyle(el);
                if (cs.overflowY === 'auto' || cs.overflowY === 'scroll') {
                  if (el.scrollHeight > el.clientHeight) {
                    let parent = el.parentElement;
                    while (parent) {
                      const pcs = window.getComputedStyle(parent);
                      if (pcs.overflowY === 'auto' || pcs.overflowY === 'scroll') {
                        if (parent.scrollHeight > parent.clientHeight) {
                          nestedCount++;
                          break;
                        }
                      }
                      parent = parent.parentElement;
                    }
                  }
                }
              });
              return nestedCount;
            });
            if (nestedScrolls > 0) errors.push(nestedScrolls + ' nested scrollable elements detected');

            if (consoleErrors.length > 0) {
              errors.push('Console errors: ' + consoleErrors.join('; '));
            }

            const screenshotPath = path.join(reportDir, browserName + '-' + (route.replace(/\//g, '_') || 'home') + '-' + width + 'x900-' + theme + '.png');
            await page.screenshot({ path: screenshotPath, fullPage: true });

            if (errors.length > 0) {
              hasFailures = true;
              auditResults.push({ browser: browserName, route, width, theme, status: 'FAIL', errors });
            } else {
              auditResults.push({ browser: browserName, route, width, theme, status: 'PASS' });
            }
          } catch (err) {
            hasFailures = true;
            auditResults.push({ browser: browserName, route, width, theme, status: 'ERROR', errors: [err.message] });
          }
        }
        await context.close();
      }
    }
    await browser.close();
  }

  const reportPath = path.join(process.cwd(), 'verification', 'audit.json');
  fs.writeFileSync(reportPath, JSON.stringify(auditResults, null, 2));

  console.log('Audit completed. Report written to ' + reportPath);
  if (hasFailures) {
    console.log('Layout audit found failures. Check verification/audit.json.');
    process.exit(1);
  } else {
    console.log('Layout audit PASSED cleanly with zero failures!');
    process.exit(0);
  }
}

runAudit();
