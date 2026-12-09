import fs from 'fs';
import path from 'path';
import { test, expect, Page } from '@playwright/test';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-22.4/evidence');

async function assertNoHorizontalOverflow(page: Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth, `Horizontal overflow: ${scrollWidth} > ${innerWidth}`).toBeLessThanOrEqual(innerWidth + 1);
}

async function addCatalogAppliance(page: Page, searchTerm: string): Promise<boolean> {
  const searchInput = page.locator('input[placeholder*="جستجو"], input[placeholder*="Search"]').first();
  if (await searchInput.isVisible({ timeout: 2000 }).catch(() => false)) {
    await searchInput.fill(searchTerm);
    await page.waitForTimeout(250);
  }
  const collapsed = page.locator('button[aria-expanded="false"]');
  const count = await collapsed.count();
  for (let i = 0; i < count; i++) {
    await collapsed.first().click();
    await page.waitForTimeout(100);
  }
  const addBtn = page.getByRole('button', { name: /^افزودن به ساختمان$|^Add to Building$/i }).first();
  let added = false;
  if (await addBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    await addBtn.click();
    added = true;
    await page.waitForTimeout(150);
  }
  if (await searchInput.isVisible({ timeout: 1000 }).catch(() => false)) {
    await searchInput.fill('');
    await page.waitForTimeout(150);
  }
  return added;
}

async function addCustomAppliance(
  page: Page,
  name: string,
  powerW: string,
  zoneIndex?: number,
) {
  const customBtn = page.getByRole('button', { name: /افزودن بار دلخواه دستی|افزودن بار اختصاصی دستی|Custom/i }).first();
  await expect(customBtn).toBeVisible({ timeout: 5000 });
  await customBtn.click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible({ timeout: 5000 });
  await dialog.locator('#custom-name').fill(name);
  await dialog.locator('#custom-power').fill(powerW);
  if (zoneIndex !== undefined) {
    const trigger = dialog.locator('#custom-zone');
    if (await trigger.isVisible({ timeout: 1000 }).catch(() => false)) {
      await trigger.click();
      await page.getByRole('option').nth(zoneIndex).click();
    }
  }
  await dialog.locator('button[type="submit"]').click();
  await expect(dialog).toBeHidden({ timeout: 5000 });
}

test.describe('Phase 22.4 — Premium Architectural Isometric Diorama Visuals', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeAll(() => {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  });

  test('captures all 11 required visual verification screenshots across desktop & mobile', async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/fa/calculator', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);

    const schematicCard = page.locator('[data-view-mode]').first();
    await expect(schematicCard).toBeVisible({ timeout: 10000 });
    await expect(page.locator('[data-appliance-icon="tv"]').first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('[data-appliance-icon="refrigerator"]').first()).toBeVisible({ timeout: 10000 });

    // 1. Full architectural overview
    await schematicCard.scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '01-full-architectural-overview.png') });

    // Add full suite of appliances in their natural architectural zones
    // zoneIndex: 0=living, 1=kitchen, 2=climate, 3=utility
    const hasCatalogSearch = await page
      .locator('input[placeholder*="جستجو"], input[placeholder*="Search"]')
      .first()
      .isVisible({ timeout: 1000 })
      .catch(() => false);

    if (!hasCatalogSearch || !(await addCatalogAppliance(page, 'رایانه'))) {
      await addCustomAppliance(page, 'رایانه رومیزی', '220', 0);
    }
    if (!hasCatalogSearch || !(await addCatalogAppliance(page, 'کولر گازی'))) {
      await addCustomAppliance(page, 'کولر گازی اسپلیت', '1200', 2);
    }
    if (!hasCatalogSearch || !(await addCatalogAppliance(page, 'کتری'))) {
      await addCustomAppliance(page, 'کتری برقی', '1500', 1);
    }
    if (!hasCatalogSearch || !(await addCatalogAppliance(page, 'مایکروویو'))) {
      await addCustomAppliance(page, 'مایکروویو', '1200', 1);
    }
    await addCustomAppliance(page, 'ماشین لباسشویی', '2000', 3);
    await addCustomAppliance(page, 'پنکه ایستاده', '65', 2);

    // Run solar calculation so rooftop solar installation renders real PV panels
    const calcBtn = page.getByRole('button', { name: /محاسبه سیستم خورشیدی|محاسبه|Calculate/i }).first();
    if (await calcBtn.isVisible({ timeout: 2500 }).catch(() => false)) {
      await calcBtn.click();
      await page.waitForTimeout(1200);
    }

    await schematicCard.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);

    // 2. Close-up architectural detail
    await page.getByTestId('view-btn-closeup').click();
    await expect(schematicCard).toHaveAttribute('data-view-mode', 'closeup');
    await page.waitForTimeout(450);
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '02-closeup-architectural-detail.png') });

    // 3. Television close-up (selected in closeup view)
    await page.locator('[data-appliance-icon="tv"] [role="button"]').first().click();
    await page.waitForTimeout(250);
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '03-television-closeup.png') });

    // 4. Refrigerator close-up (in interior view so kitchen + fridge are clearly framed)
    await page.getByTestId('view-btn-interior').click();
    await expect(schematicCard).toHaveAttribute('data-view-mode', 'interior');
    await page.waitForTimeout(400);
    await page.locator('[data-appliance-icon="refrigerator"] [role="button"]').first().click();
    await page.waitForTimeout(250);
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '04-refrigerator-closeup.png') });

    // 5. Washing machine close-up
    const washer = page.locator('[data-appliance-icon="washing_machine"] [role="button"]').first();
    await expect(washer).toBeVisible({ timeout: 3000 });
    await washer.click();
    await page.waitForTimeout(250);
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '05-washing-machine-closeup.png') });

    // 6. AC and fan close-up
    const ac = page.locator('[data-appliance-icon="ac"] [role="button"]').first();
    if (await ac.isVisible({ timeout: 2000 }).catch(() => false)) {
      await ac.click();
      await page.waitForTimeout(250);
    }
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '06-ac-and-fan-closeup.png') });

    // 7. Complete kitchen composition (kettle, microwave, fridge)
    const kettle = page.locator('[data-appliance-icon="kettle"] [role="button"]').first();
    if (await kettle.isVisible({ timeout: 2000 }).catch(() => false)) {
      await kettle.click();
      await page.waitForTimeout(250);
    }
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '07-complete-kitchen-composition.png') });

    // 8. Interior with multiple appliances (deselected for unobstructed view)
    const closeBtn = page.locator('[data-testid="isometric-appliance-tooltip"] button').first();
    if (await closeBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
      await closeBtn.click();
      await page.waitForTimeout(200);
    }
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '08-interior-multiple-appliances.png') });

    // 9. Rooftop solar installation
    await page.getByTestId('view-btn-rooftop').click();
    await expect(schematicCard).toHaveAttribute('data-view-mode', 'rooftop');
    await page.waitForTimeout(450);
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '09-rooftop-solar-installation.png') });

    // 10. Mobile overview (390px)
    await page.getByTestId('view-btn-overview').click();
    await expect(schematicCard).toHaveAttribute('data-view-mode', 'overview');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    await assertNoHorizontalOverflow(page);
    await schematicCard.scrollIntoViewIfNeeded();
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '10-mobile-overview.png') });

    // 11. Mobile appliance selection (390px)
    await page.locator('[data-appliance-icon="tv"] [role="button"]').first().click();
    await page.waitForTimeout(300);
    await expect(page.getByTestId('isometric-appliance-tooltip')).toBeVisible();
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '11-mobile-appliance-selection.png') });
  });
});
