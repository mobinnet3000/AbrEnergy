import { test, expect, Page } from '@playwright/test';
import * as path from 'path';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-15/evidence');
const AFTER_DIR = path.resolve(__dirname, '../../docs/reports/phase-15/after');

test.describe('Phase 15 - Interactive Load Builder & Isometric Energy Visualization', () => {
  test.describe.configure({ mode: 'serial' });

  test('Desktop (1440px): Full Load Builder, Isometric Building & Sizing', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 950 });
    await page.goto('/fa/calculator');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // 1. Initial page state with Catalog & Empty Isometric Canvas
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, '01-desktop-initial-state.png'),
    });
    await page.screenshot({
      path: path.join(AFTER_DIR, '01-desktop-initial-state.png'),
    });

    // 2. Add appliances from Catalog
    // Add Refrigerator
    const addButtons = page.getByRole('button', { name: /افزودن به ساختمان/ });
    if ((await addButtons.count()) > 0) {
      await addButtons.first().click();
      await page.waitForTimeout(600);
    }

    // Switch to Cooling category and add Split AC
    const coolingTab = page.getByRole('button', { name: /سرمایشی و گرمایشی/ });
    if (await coolingTab.isVisible()) {
      await coolingTab.click();
      await page.waitForTimeout(800);
      const acAddBtn = page.getByRole('button', { name: /افزودن به ساختمان/ }).first();
      if (await acAddBtn.isVisible()) {
        await acAddBtn.click();
        await page.waitForTimeout(600);
      }
    }

    // Switch to Lighting category and add Lamps
    const lightingTab = page.getByRole('button', { name: /روشنایی/ });
    if (await lightingTab.isVisible()) {
      await lightingTab.click();
      await page.waitForTimeout(800);
      const lampAddBtn = page.getByRole('button', { name: /افزودن به ساختمان/ }).first();
      if (await lampAddBtn.isVisible()) {
        await lampAddBtn.click();
        await page.waitForTimeout(600);
      }
    }

    // Switch to All tab
    const allTab = page.getByRole('button', { name: /همه لوازم/ });
    if (await allTab.isVisible()) {
      await allTab.click();
      await page.waitForTimeout(500);
    }

    // 3. Adjust quantities: Increase lamps quantity
    const increaseButtons = page.getByLabel('افزایش تعداد');
    if ((await increaseButtons.count()) > 0) {
      await increaseButtons.last().click();
      await page.waitForTimeout(300);
      await increaseButtons.last().click();
      await page.waitForTimeout(300);
      await increaseButtons.last().click();
      await page.waitForTimeout(300);
    }

    // 4. Scroll to Isometric Canvas and capture interaction
    const isoHeader = page.locator('text=شماتیک ایزومتریک هوشمند ساختمان');
    if (await isoHeader.isVisible()) {
      await isoHeader.scrollIntoViewIfNeeded();
      await page.waitForTimeout(800);
      await page.screenshot({
        path: path.join(EVIDENCE_DIR, '02-desktop-isometric-populated.png'),
      });
      await page.screenshot({
        path: path.join(AFTER_DIR, '02-desktop-isometric-populated.png'),
      });

      // Toggle Night Mode (button text contains 'حالت روز' or 'حالت شب')
      const nightToggle = page.locator('button:has-text("حالت روز"), button:has-text("حالت شب")').first();
      if (await nightToggle.isVisible()) {
        await nightToggle.click();
        await page.waitForTimeout(800);
        await page.screenshot({
          path: path.join(EVIDENCE_DIR, '03-desktop-isometric-night-mode.png'),
        });
        await page.screenshot({
          path: path.join(AFTER_DIR, '03-desktop-isometric-night-mode.png'),
        });

        // Toggle back to Day Mode
        await nightToggle.click();
        await page.waitForTimeout(500);
      }

      // Hover / Click an appliance node to trigger interactive detail tooltip
      const interactiveNode = page.locator('svg[role="img"] g[role="button"]').first();
      if (await interactiveNode.isVisible()) {
        await interactiveNode.click();
        await page.waitForTimeout(600);
        await page.screenshot({
          path: path.join(EVIDENCE_DIR, '04-desktop-isometric-node-inspected.png'),
        });
        await page.screenshot({
          path: path.join(AFTER_DIR, '04-desktop-isometric-node-inspected.png'),
        });
      }
    }

    // 5. Capture Live Energy Summary Section
    const liveSummary = page.locator('text=تراز و تحلیل زنده مصرف انرژی الکتریکی');
    if (await liveSummary.isVisible()) {
      await liveSummary.scrollIntoViewIfNeeded();
      await page.waitForTimeout(800);
      await page.screenshot({
        path: path.join(EVIDENCE_DIR, '05-desktop-live-energy-summary.png'),
      });
      await page.screenshot({
        path: path.join(AFTER_DIR, '05-desktop-live-energy-summary.png'),
      });
    }

    // 6. Capture Catalog search and variant picker
    const searchInput = page.getByPlaceholder(/جستجوی نام وسیله/);
    if (await searchInput.isVisible()) {
      await searchInput.scrollIntoViewIfNeeded();
      await searchInput.fill('کولر');
      await page.waitForTimeout(600);
      await page.screenshot({
        path: path.join(EVIDENCE_DIR, '06-desktop-catalog-search-filtered.png'),
      });
      await page.screenshot({
        path: path.join(AFTER_DIR, '06-desktop-catalog-search-filtered.png'),
      });
      await searchInput.clear();
      await page.waitForTimeout(400);
    }

    // 7. Capture Full Page Result with Phase 13 official solar engineering calculations
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, '07-desktop-full-results-1440px.png'),
      fullPage: true,
    });
    await page.screenshot({
      path: path.join(AFTER_DIR, '07-desktop-full-results-1440px.png'),
      fullPage: true,
    });
  });

  test('Tablet (768px): Responsive Isometric & Catalog Layout', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/fa/calculator');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);

    // Add 2 appliances
    const addButtons = page.getByRole('button', { name: /افزودن به ساختمان/ });
    if ((await addButtons.count()) > 0) {
      await addButtons.first().click();
      await page.waitForTimeout(500);
    }

    // Capture isometric on tablet
    const isoHeader = page.locator('text=شماتیک ایزومتریک هوشمند ساختمان');
    if (await isoHeader.isVisible()) {
      await isoHeader.scrollIntoViewIfNeeded();
      await page.waitForTimeout(800);
      await page.screenshot({
        path: path.join(EVIDENCE_DIR, '08-tablet-isometric-768px.png'),
      });
      await page.screenshot({
        path: path.join(AFTER_DIR, '08-tablet-isometric-768px.png'),
      });
    }

    await page.screenshot({
      path: path.join(EVIDENCE_DIR, '09-tablet-full-page-768px.png'),
      fullPage: true,
    });
    await page.screenshot({
      path: path.join(AFTER_DIR, '09-tablet-full-page-768px.png'),
      fullPage: true,
    });
  });

  test('Mobile (390px): Mobile UX, Isometric Canvas & Touch Controls', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/fa/calculator');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);

    // Add appliance
    const addBtn = page.getByRole('button', { name: /افزودن به ساختمان/ }).first();
    if (await addBtn.isVisible()) {
      await addBtn.click();
      await page.waitForTimeout(500);
    }

    // Capture mobile top / catalog
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, '10-mobile-390px-catalog.png'),
    });
    await page.screenshot({
      path: path.join(AFTER_DIR, '10-mobile-390px-catalog.png'),
    });

    // Scroll to mobile isometric canvas
    const isoHeader = page.locator('text=شماتیک ایزومتریک هوشمند ساختمان');
    if (await isoHeader.isVisible()) {
      await isoHeader.scrollIntoViewIfNeeded();
      await page.waitForTimeout(800);
      await page.screenshot({
        path: path.join(EVIDENCE_DIR, '11-mobile-390px-isometric.png'),
      });
      await page.screenshot({
        path: path.join(AFTER_DIR, '11-mobile-390px-isometric.png'),
      });
    }

    // Capture mobile full page
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, '12-mobile-full-page-390px.png'),
      fullPage: true,
    });
    await page.screenshot({
      path: path.join(AFTER_DIR, '12-mobile-full-page-390px.png'),
      fullPage: true,
    });
  });

  test('Mobile Small (375px): Compact Viewport Verification', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/fa/calculator');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);

    // Capture mobile small full page
    await page.screenshot({
      path: path.join(AFTER_DIR, '13-mobile-compact-full-page-375px.png'),
      fullPage: true,
    });
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, '13-mobile-compact-full-page-375px.png'),
      fullPage: true,
    });
  });

  test('Multilingual Layout: English (en) & Arabic (ar)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // English LTR
    await page.goto('/en/calculator');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, '14-multilingual-en-ltr.png'),
    });
    await page.screenshot({
      path: path.join(AFTER_DIR, '14-multilingual-en-ltr.png'),
    });

    // Arabic RTL
    await page.goto('/ar/calculator');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, '15-multilingual-ar-rtl.png'),
    });
    await page.screenshot({
      path: path.join(AFTER_DIR, '15-multilingual-ar-rtl.png'),
    });
  });
});
