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

const viewports = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 }
];

async function main() {
  const browser = await chromium.launch();
  const dir = path.join(process.cwd(), 'verification', 'before');
  fs.mkdirSync(dir, { recursive: true });

  for (const vp of viewports) {
    const context = await browser.newContext({ viewport: vp });
    const page = await context.newPage();

    for (const route of routes) {
      try {
        const url = `http://localhost:3000${route}`;
        await page.goto(url, { waitUntil: 'networkidle', timeout: 10000 });
        const name = route === '/' ? 'home' : route.replace(/\//g, '_').slice(1);
        const filename = path.join(dir, `${name}-${vp.width}x${vp.height}.png`);
        await page.screenshot({ path: filename, fullPage: true });
        console.log(`Captured: ${route} at ${vp.width}x${vp.height}`);
      } catch (err) {
        console.error(`Failed to capture ${route} at ${vp.width}x${vp.height}:`, err.message);
      }
    }
    await context.close();
  }

  await browser.close();
}

main();
