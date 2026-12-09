import fs from 'fs';
import path from 'path';
import { test, expect, Page } from '@playwright/test';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-22.3/evidence');

async function assertNoHorizontalOverflow(page: Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth, `Horizontal overflow: ${scrollWidth} > ${innerWidth}`).toBeLessThanOrEqual(innerWidth + 1);
}

async function addCatalogAppliance(page: Page, searchPattern: RegExp) {
  const searchInput = page.locator('input[placeholder*="جستجو"], input[placeholder*="Search"]').first();
  if (await searchInput.isVisible({ timeout: 2000 }).catch(() => false)) {
    const match = searchPattern.source.split('|')[0];
    await searchInput.fill(match);
    await page.waitForTimeout(250);
  }
  // Expand any collapsed category accordion so the filtered item is visible
  const collapsed = page.locator('button[aria-expanded="false"]');
  const count = await collapsed.count();
  for (let i = 0; i < count; i++) {
    await collapsed.first().click();
    await page.waitForTimeout(100);
  }
  const addBtn = page.getByRole('button', { name: /^افزودن به ساختمان$|^Add to Building$/i }).first();
  if (await addBtn.isVisible({ timeout: 2500 }).catch(() => false)) {
    await addBtn.click();
    await page.waitForTimeout(150);
  }
  if (await searchInput.isVisible({ timeout: 1000 }).catch(() => false)) {
    await searchInput.fill('');
    await page.waitForTimeout(150);
  }
}

async function addCustomAppliance(page: Page, name: string, powerW: string) {
  const customBtn = page.getByRole('button', { name: /افزودن بار دلخواه دستی|افزودن بار اختصاصی دستی|Custom/i }).first();
  await expect(customBtn).toBeVisible({ timeout: 5000 });
  await customBtn.click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible({ timeout: 5000 });
  await dialog.locator('#custom-name').fill(name);
  await dialog.locator('#custom-power').fill(powerW);
  await dialog.locator('button[type="submit"]').click();
  await expect(dialog).toBeHidden({ timeout: 5000 });
}

test.describe('Phase 22.3 — Premium Isometric Appliance Visualization E2E', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeAll(() => {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  });

  test('captures all 9 required visual verification screenshots across desktop & mobile', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/fa/calculator', { waitUntil: 'networkidle' });

    const schematicCard = page.locator('[data-view-mode]').first();
    await expect(schematicCard).toBeVisible({ timeout: 10000 });
    await expect(page.locator('[data-appliance-icon="tv"]').first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('[data-appliance-icon="refrigerator"]').first()).toBeVisible({ timeout: 10000 });

    // 1. Full building overview
    await schematicCard.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '01-full-building-overview.png') });

    // 3. Television representation (selected)
    await page.locator('[data-appliance-icon="tv"] [role="button"]').first().click();
    await page.waitForTimeout(250);
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '03-tv-representation.png') });

    // 4. Refrigerator representation (selected)
    await page.locator('[data-appliance-icon="refrigerator"] [role="button"]').first().click();
    await page.waitForTimeout(250);
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '04-refrigerator-representation.png') });

    // Clear selection by clicking refrigerator again
    await page.locator('[data-appliance-icon="refrigerator"] [role="button"]').first().click();

    // Add more appliances from catalog so we can inspect Living Room, Kitchen, AC/Fan, Washer
    await addCatalogAppliance(page, /رایانه/i);
    await addCatalogAppliance(page, /کولر گازی/i);
    await addCatalogAppliance(page, /کتری/i);
    await addCatalogAppliance(page, /مایکروویو/i);

    // Add Washing Machine and Fan via Custom Appliance dialog to verify their dedicated SVGs
    await addCustomAppliance(page, 'ماشین لباسشویی', '2000');
    await addCustomAppliance(page, 'پنکه ایستاده', '65');

    await schematicCard.scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);

    // 2. Close-up of living room & appliances
    await page.getByTestId('view-btn-closeup').click();
    await expect(schematicCard).toHaveAttribute('data-view-mode', 'closeup');
    await page.waitForTimeout(350);
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '02-closeup-living-room.png') });

    // 5. Washing machine representation (selected)
    const washer = page.locator('[data-appliance-icon="washing_machine"] [role="button"]').first();
    if (await washer.isVisible({ timeout: 3000 }).catch(() => false)) {
      await washer.click();
      await page.waitForTimeout(250);
    }
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '05-washing-machine-representation.png') });

    // 6. Air conditioner and fan representations
    const ac = page.locator('[data-appliance-icon="ac"] [role="button"]').first();
    if (await ac.isVisible({ timeout: 3000 }).catch(() => false)) {
      await ac.click();
      await page.waitForTimeout(250);
    }
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '06-ac-and-fan-representations.png') });

    // 7. Kitchen appliance group
    const fridge = page.locator('[data-appliance-icon="refrigerator"] [role="button"]').first();
    await fridge.click();
    await page.waitForTimeout(250);
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '07-kitchen-appliance-group.png') });

    // 8. Interior view with multiple appliances
    await page.getByTestId('view-btn-interior').click();
    await expect(schematicCard).toHaveAttribute('data-view-mode', 'interior');
    await page.waitForTimeout(400);
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '08-interior-view-multiple-appliances.png') });

    // Verify Rooftop view also works cleanly, then deselect for clean mobile view
    await page.getByTestId('view-btn-rooftop').click();
    await expect(schematicCard).toHaveAttribute('data-view-mode', 'rooftop');
    await page.getByTestId('view-btn-overview').click();
    await fridge.click();
    await page.waitForTimeout(200);

    // 9. Mobile 390px visualization
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    const closeTooltipBtn = page.locator('[data-testid="isometric-appliance-tooltip"] button').first();
    if (await closeTooltipBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
      await closeTooltipBtn.click();
      await page.waitForTimeout(200);
    }
    await assertNoHorizontalOverflow(page);
    await schematicCard.scrollIntoViewIfNeeded();
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '09-mobile-visualization.png') });
  });
});
