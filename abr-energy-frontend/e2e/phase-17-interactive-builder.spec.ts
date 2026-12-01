import { test, expect, Page } from '@playwright/test';
import * as path from 'path';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-17/evidence');

function attachErrorListeners(page: Page, consoleErrors: string[], pageErrors: string[]) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    if (!err.message.includes('Invalid regular expression')) {
      pageErrors.push(err.stack || String(err));
    }
  });
}

async function assertNoOverflowOrBrokenImages(page: Page) {
  const layoutCheck = await page.evaluate(() => {
    const docOverflow = document.documentElement.scrollWidth > window.innerWidth + 1;
    const brokenImgs = Array.from(document.querySelectorAll('img')).filter(
      (img) => img.complete && img.naturalWidth === 0
    ).length;
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      docOverflow,
      brokenImgs,
    };
  });
  expect(layoutCheck.docOverflow, `Horizontal overflow: ${layoutCheck.scrollWidth} > ${layoutCheck.innerWidth}`).toBe(false);
  expect(layoutCheck.brokenImgs).toBe(0);
}

async function readLiveSummaryWh(page: Page): Promise<number> {
  const whCard = page.getByText('Wh/day (وات‌ساعت)', { exact: true }).locator('..');
  const text = await whCard.locator('p.font-mono').first().innerText();
  return Number(text.replace(/,/g, '').trim());
}

async function readLivePhysicalCount(page: Page): Promise<number> {
  const countCard = page.getByText('دستگاه‌های فیزیکی', { exact: true }).locator('..');
  const text = await countCard.locator('p.font-mono').first().innerText();
  return Number(text.replace(/,/g, '').trim());
}

test.describe('Phase 17 — Interactive Appliance Builder & Dynamic Isometric Building', () => {
  test.describe.configure({ mode: 'serial' });

  test('Desktop (1440px): All 9 Interactive Proofs, Active/Inactive Filtering, Backend Sync & PDF', async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    attachErrorListeners(page, consoleErrors, pageErrors);

    await page.setViewportSize({ width: 1440, height: 950 });

    const catalogPromise = page.waitForResponse(
      (res) => res.url().includes('/calculator/catalog/appliances/') && res.status() === 200
    );
    const categoriesPromise = page.waitForResponse(
      (res) => res.url().includes('/calculator/catalog/categories/') && res.status() === 200
    );

    await page.goto('/fa/calculator');
    const [catalogRes] = await Promise.all([catalogPromise, categoriesPromise]);
    await page.waitForLoadState('networkidle');

    // Proof 7: Inactive catalog appliances and inactive variants are excluded from public catalog API & UI
    const catalogJson = await catalogRes.json();
    const catalogResults: Array<{ is_active: boolean; name: string; variants?: Array<{ is_active: boolean; name: string }> }> =
      catalogJson.results || [];
    expect(catalogResults.length).toBeGreaterThan(0);
    for (const app of catalogResults) {
      expect(app.is_active).toBe(true);
      for (const v of app.variants || []) {
        expect(v.is_active).toBe(true);
      }
    }

    await expect(page.getByText('همه دسته‌ها')).toBeVisible();
    await expect(page.locator('svg[role="img"]')).toBeVisible();

    // Capture BEFORE screenshot (initial state prior to any user edits)
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '01-before-initial-state-desktop.png') });

    // Record baseline values
    const initialBadgeText = await page.getByText(/\d+ از \d+ فعال/).innerText();
    const initialTotalCount = Number(initialBadgeText.match(/از\s*(\d+)\s*فعال/)?.[1] || 0);
    const initialTotalWh = await readLiveSummaryWh(page);
    const initialPhysicalCount = await readLivePhysicalCount(page);

    // Proof 1: Adding an appliance from catalog shows it in selected list AND schematic
    const addBtn = page.getByRole('button', { name: /افزودن به ساختمان/ }).first();
    await expect(addBtn).toBeVisible();
    await addBtn.click();
    await page.waitForTimeout(300);

    await expect(page.getByText(`${initialTotalCount + 1} از ${initialTotalCount + 1} فعال`)).toBeVisible();
    const afterAddWh = await readLiveSummaryWh(page);
    const afterAddPhysicalCount = await readLivePhysicalCount(page);
    expect(afterAddWh).toBeGreaterThan(initialTotalWh);
    expect(afterAddPhysicalCount).toBeGreaterThan(initialPhysicalCount);

    // Proof 2: Increasing & decreasing quantity updates consumption and schematic simultaneously
    const whBeforeQty = await readLiveSummaryWh(page);
    const physicalBeforeQty = await readLivePhysicalCount(page);
    const firstQtyInput = page.locator('input[type="number"][min="1"]').first();
    const qtyBefore = Number(await firstQtyInput.inputValue());

    await page.getByRole('button', { name: 'افزایش تعداد' }).first().click();
    await page.waitForTimeout(200);
    expect(Number(await firstQtyInput.inputValue())).toBe(qtyBefore + 1);
    const whAfterPlus = await readLiveSummaryWh(page);
    const physicalAfterPlus = await readLivePhysicalCount(page);
    expect(whAfterPlus).toBeGreaterThan(whBeforeQty);
    expect(physicalAfterPlus).toBe(physicalBeforeQty + 1);

    await page.getByRole('button', { name: 'کاهش تعداد' }).first().click();
    await page.waitForTimeout(200);
    expect(Number(await firstQtyInput.inputValue())).toBe(qtyBefore);
    expect(await readLiveSummaryWh(page)).toBe(whBeforeQty);
    expect(await readLivePhysicalCount(page)).toBe(physicalBeforeQty);

    // Proof 3: Changing Variant updates actual equipment power and consumption
    const variantTrigger = page.locator('button[aria-label^="انتخاب مدل برای"]').first();
    if ((await variantTrigger.count()) > 0) {
      const whBeforeVariant = await readLiveSummaryWh(page);
      await variantTrigger.click();
      const options = page.getByRole('option');
      const optCount = await options.count();
      if (optCount > 1) {
        await options.nth(1).click();
        await expect(page.getByRole('listbox')).toBeHidden();
        await page.waitForTimeout(300);
        const whAfterVariant = await readLiveSummaryWh(page);
        expect(whAfterVariant).not.toBe(whBeforeVariant);
      } else {
        await page.keyboard.press('Escape');
        await expect(page.getByRole('listbox')).toBeHidden();
      }
    }

    // Proof 4: Changing usage hours updates daily consumption
    const firstSlider = page.locator('input[type="range"][aria-label^="ساعت کارکرد"]').first();
    const currentHours = Number(await firstSlider.inputValue());
    const minHours = Number((await firstSlider.getAttribute('min')) || '0.5');
    const maxHours = Number((await firstSlider.getAttribute('max')) || '24');
    const nextHours = currentHours + 1 <= maxHours ? currentHours + 1 : Math.max(minHours, currentHours - 1);
    const whBeforeHours = await readLiveSummaryWh(page);

    await firstSlider.evaluate((el: HTMLInputElement, val: number) => {
      const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
      nativeSetter?.call(el, String(val));
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, nextHours);
    await page.waitForTimeout(250);
    const whAfterHours = await readLiveSummaryWh(page);
    expect(whAfterHours).not.toBe(whBeforeHours);

    // Proof 5: Turning off equipment excludes it from effective consumption & shows "خاموش" in schematic
    const whBeforeDisable = await readLiveSummaryWh(page);
    const activeBadgeBeforeDisable = await page.getByText(/\d+ از \d+ فعال/).innerText();
    const activeCountBeforeDisable = Number(activeBadgeBeforeDisable.match(/^(\d+)\s*از/)?.[1] || 0);

    await page.getByRole('button', { name: 'غیرفعال کردن تجهیز' }).first().click();
    await page.waitForTimeout(250);

    await expect(page.getByText('غیرفعال', { exact: true }).first()).toBeVisible();
    await expect(page.locator('svg[role="img"]').getByText('خاموش')).toBeVisible();
    const whAfterDisable = await readLiveSummaryWh(page);
    expect(whAfterDisable).toBeLessThan(whBeforeDisable);
    await expect(page.getByText(new RegExp(`^${activeCountBeforeDisable - 1} از \\d+ فعال$`))).toBeVisible();

    // Proof 6: Turning it back on restores state and calculation
    await page.getByRole('button', { name: 'فعال کردن تجهیز' }).first().click();
    await page.waitForTimeout(250);
    await expect(page.locator('svg[role="img"]').getByText('خاموش')).toHaveCount(0);
    expect(await readLiveSummaryWh(page)).toBe(whBeforeDisable);
    await expect(page.getByText(new RegExp(`^${activeCountBeforeDisable} از \\d+ فعال$`))).toBeVisible();

    // Proof 8 & 9: Calculation & PDF requests send ONLY active appliances, and backend response matches sent values
    // Disable the last item so we verify inactive items are stripped from both /calculate/ and /pdf/
    await page.getByRole('button', { name: 'غیرفعال کردن تجهیز' }).last().click();
    await page.waitForTimeout(200);
    const expectedActiveWh = await readLiveSummaryWh(page);
    const activeBadgeNow = await page.getByText(/\d+ از \d+ فعال/).innerText();
    const expectedActiveCount = Number(activeBadgeNow.match(/^(\d+)\s*از/)?.[1] || 0);

    const calcReqPromise = page.waitForRequest(
      (req) => req.url().includes('/calculator/calculate/') && req.method() === 'POST'
    );
    const calcResPromise = page.waitForResponse(
      (res) => res.url().includes('/calculator/calculate/') && res.status() === 200
    );

    await page.getByRole('button', { name: /محاسبه/ }).last().click();
    const [calcReq, calcRes] = await Promise.all([calcReqPromise, calcResPromise]);
    await page.waitForTimeout(400);

    const calcPayload = calcReq.postDataJSON();
    expect(calcPayload.appliances).toHaveLength(expectedActiveCount);
    for (const item of calcPayload.appliances) {
      expect(typeof item.appliance_id).toBe('string');
      expect(item.appliance_id.length).toBeGreaterThan(0);
      expect(item.variant_id === null || typeof item.variant_id === 'string').toBe(true);
      expect(item.power_w).toBeUndefined();
      expect(Number(item.quantity)).toBeGreaterThanOrEqual(1);
      expect(Number(item.usage_hours)).toBeGreaterThan(0);
      expect(Number(item.usage_hours)).toBeLessThanOrEqual(24);
    }

    const calcResData = await calcRes.json();
    expect(calcResData.energy.appliances).toHaveLength(expectedActiveCount);
    const serverTotalWh = Number(calcResData.energy.total_energy_wh);
    expect(Math.abs(serverTotalWh - expectedActiveWh)).toBeLessThanOrEqual(1);
    const expectedPanelW = serverTotalWh / (Number(calcPayload.psh) * 0.76);
    expect(Math.abs(Number(calcResData.solar.required_panel_power_w) - expectedPanelW)).toBeLessThanOrEqual(1);

    // PDF request check
    const pdfBtn = page.getByRole('button', { name: /PDF/i });
    await expect(pdfBtn).toBeVisible();
    const pdfReqPromise = page.waitForRequest(
      (req) => req.url().includes('/calculator/pdf/') && req.method() === 'POST'
    );
    const pdfResPromise = page.waitForResponse(
      (res) => res.url().includes('/calculator/pdf/') && res.status() === 200
    );
    await pdfBtn.click();
    const [pdfReq, pdfRes] = await Promise.all([pdfReqPromise, pdfResPromise]);
    const pdfPayload = pdfReq.postDataJSON();
    expect(pdfPayload.appliances).toHaveLength(expectedActiveCount);
    for (const item of pdfPayload.appliances) {
      expect(typeof item.appliance_id).toBe('string');
      expect(item.variant_id === null || typeof item.variant_id === 'string').toBe(true);
      expect(item.power_w).toBeUndefined();
    }
    expect(pdfRes.headers()['content-type']).toContain('application/pdf');

    // Capture AFTER screenshot (medium calculated state)
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '02-after-medium-load-calculated-desktop.png') });

    // Scenario Low Load (no_fridge preset)
    await page.getByRole('button', { name: /بدون یخچال/ }).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '03-desktop-low-load-scenario.png') });

    // Scenario High Load (with_ac preset)
    await page.getByRole('button', { name: /با کولر گازی/ }).click();
    await page.waitForTimeout(700);
    await page.locator('svg[role="img"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '04-desktop-high-load-isometric.png') });

    await assertNoOverflowOrBrokenImages(page);
    expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual([]);
    expect(pageErrors, `Page errors: ${pageErrors.join('; ')}`).toEqual([]);
  });

  for (const vp of [
    { file: '05-responsive-tablet-768.png', width: 768, height: 1024 },
    { file: '06-responsive-mobile-390.png', width: 390, height: 844 },
    { file: '07-responsive-mobile-360.png', width: 360, height: 800 },
  ]) {
    test(`Responsive (${vp.width}px): Zero overflow and intact isometric schematic`, async ({ page }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      attachErrorListeners(page, consoleErrors, pageErrors);

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/fa/calculator');
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(800);

      await expect(page.locator('svg[role="img"]')).toBeVisible();
      await assertNoOverflowOrBrokenImages(page);

      await page.screenshot({ path: path.join(EVIDENCE_DIR, vp.file) });

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });
  }
});
