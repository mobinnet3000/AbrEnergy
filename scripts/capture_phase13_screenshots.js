const { chromium } = require('../abr-energy-frontend/node_modules/@playwright/test');
const path = require('path');
const fs = require('fs');

async function main() {
  const browser = await chromium.launch({ headless: true });
  const outDir = path.join(__dirname, '..', 'docs', 'reports', 'phase-13', 'after');
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const viewports = [
    { name: 'calculator-desktop.png', width: 1280, height: 900 },
    { name: 'calculator-tablet.png', width: 768, height: 1024 },
    { name: 'calculator-mobile.png', width: 375, height: 812 },
  ];

  for (const vp of viewports) {
    const page = await browser.newPage({
      viewport: { width: vp.width, height: vp.height },
      locale: 'fa-IR',
    });

    console.log(`Navigating to http://localhost:3000/fa/calculator at ${vp.width}x${vp.height}...`);
    await page.goto('http://localhost:3000/fa/calculator', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const initialPath = path.join(outDir, vp.name);
    await page.screenshot({ path: initialPath, fullPage: true });
    console.log(`Saved initial screenshot: ${initialPath}`);

    // Click calculate button on desktop to capture calculated results
    if (vp.name === 'calculator-desktop.png') {
      const calcBtn = page.getByRole('button', { name: /محاسبه/i });
      if (await calcBtn.count() > 0) {
        await calcBtn.first().click();
        await page.waitForTimeout(2000);
        const calculatedPath = path.join(outDir, 'calculator-desktop-calculated.png');
        await page.screenshot({ path: calculatedPath, fullPage: true });
        console.log(`Saved calculated screenshot: ${calculatedPath}`);
      }
    }

    await page.close();
  }

  await browser.close();
  console.log('All screenshots captured successfully.');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
