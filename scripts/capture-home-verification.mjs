import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

async function capture() {
  const browser = await chromium.launch();
  const dir = path.join(process.cwd(), 'verification');
  fs.mkdirSync(dir, { recursive: true });

  const viewports = [
    { width: 1440, height: 900, name: '1440x900' },
    { width: 390, height: 844, name: '390x844' }
  ];

  for (const vp of viewports) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(dir, `home-after-${vp.name}.png`), fullPage: true });
    console.log(`Captured home-after-${vp.name}.png`);
    await page.close();
  }

  await browser.close();
}

capture().catch(console.error);
