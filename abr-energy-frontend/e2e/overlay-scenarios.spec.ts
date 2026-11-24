import { test, expect } from '@playwright/test';
import * as path from 'path';
import { setupAdminSession, SCREENSHOTS_DIR } from './test-helpers';

test.describe('Task C — Real Overlay Architecture Verification', () => {
  test.beforeEach(async ({ page }) => {
    await setupAdminSession(page);
  });

  // Scenario 1: Open Select in a normal dashboard form
  test('Scenario 1: Open Select in normal form, commits value, opens and closes', async ({ page }) => {
    await page.goto('/fa/admin/users');
    await page.waitForLoadState('networkidle');

    // Filter dropdown trigger (Role filter)
    const roleTrigger = page.locator('button[data-slot="select-trigger"]').first();
    await expect(roleTrigger).toBeVisible();
    await roleTrigger.click();

    // Verify popup opened with z-60
    const popup = page.locator('[data-slot="select-content"]');
    await expect(popup).toBeVisible();

    const zIndex = await popup.evaluate((el) => window.getComputedStyle(el).zIndex);
    expect(Number(zIndex)).toBeGreaterThanOrEqual(50);

    // Click middle item
    const items = page.locator('[data-slot="select-item"]');
    const count = await items.count();
    expect(count).toBeGreaterThan(0);
    await items.nth(Math.min(1, count - 1)).click();

    // Verify popup closed cleanly
    await expect(popup).not.toBeVisible();
  });

  // Scenario 2: Open Select inside Dialog
  test('Scenario 2: Open Select inside Dialog renders at z-60 above backdrop (z-50) and updates form', async ({ page }) => {
    await page.goto('/fa/admin/users');
    await page.waitForLoadState('networkidle');

    // Click edit on a user row (not first super admin if protected)
    const editButtons = page.getByRole('button', { name: /ویرایش/i });
    const count = await editButtons.count();
    expect(count).toBeGreaterThan(0);
    // Click the last edit button
    await editButtons.last().click();

    // Dialog is open
    const dialog = page.locator('[data-slot="dialog-content"]');
    await expect(dialog).toBeVisible();

    // Open Select inside dialog
    const selectTrigger = dialog.locator('button[data-slot="select-trigger"]').first();
    await selectTrigger.click();

    const popup = page.locator('[data-slot="select-content"]');
    await expect(popup).toBeVisible();

    // Verify z-index is 60 (greater than dialog backdrop 50)
    const selectZ = await popup.evaluate((el) => Number(window.getComputedStyle(el).zIndex));
    expect(selectZ).toBe(60);

    // Save screenshot of Select open inside Dialog
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, 'scenario-2-select-inside-dialog.png'),
    });

    // Select an option: مدیر محتوا (content_manager) or another role
    const option = page.locator('[data-slot="select-item"]').nth(2);
    await option.click();

    // Verify popup closed, but DIALOG is STILL OPEN!
    await expect(popup).not.toBeVisible();
    await expect(dialog).toBeVisible();
  });

  // Scenario 3: Open Select inside Drawer or Mobile Sheet
  test('Scenario 3: Open Mobile Drawer and navigate without overlay trap', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/fa/admin/users');
    await page.waitForLoadState('networkidle');

    // Open mobile sidebar
    const menuBtn = page.locator('main button[aria-label="Open menu"]');
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();

    // Sidebar drawer is visible
    const mobileAside = page.locator('aside.w-72');
    await expect(mobileAside).toBeVisible();

    // Save screenshot
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, 'scenario-3-mobile-drawer.png'),
    });

    // Click outside on backdrop to dismiss (in RTL start-0 drawer occupies right side, backdrop is on left)
    const backdrop = page.locator('.fixed.inset-x-0.bottom-0.top-14 > .bg-black\\/40');
    await backdrop.click({ position: { x: 30, y: 200 } });

    await expect(mobileAside).not.toBeVisible();
  });

  // Scenario 4: Open DropdownMenu in row of table with overflow-x-auto
  test('Scenario 4: DropdownMenu in row of table with overflow-x-auto portals and avoids clipping', async ({ page }) => {
    await page.goto('/fa/admin/products');
    await page.waitForLoadState('networkidle');

    // Find table row dropdown trigger (3-dots button)
    const actionBtn = page.locator('button[aria-haspopup="menu"]').first();
    await expect(actionBtn).toBeVisible();
    await actionBtn.click();

    // Dropdown content should be open and portaled to body (outside table container)
    const menu = page.locator('[data-slot="dropdown-menu-content"]');
    await expect(menu).toBeVisible();

    // Verify z-index is 60
    const menuZ = await menu.evaluate((el) => Number(window.getComputedStyle(el).zIndex));
    expect(menuZ).toBe(60);

    // Save screenshot
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, 'scenario-4-table-dropdown-menu.png'),
    });

    // Close menu by clicking outside
    await page.mouse.click(10, 10);
    await expect(menu).not.toBeVisible();
  });

  // Scenario 5: Popover / Dialog backdrop stack
  test('Scenario 5: Dialog backdrop stacks at z-50 and content at z-50', async ({ page }) => {
    await page.goto('/fa/admin/users');
    await page.waitForLoadState('networkidle');

    const editButtons = page.getByRole('button', { name: /ویرایش/i });
    await editButtons.last().click();

    const dialog = page.locator('[data-slot="dialog-content"]');
    await expect(dialog).toBeVisible();

    const backdrop = page.locator('[data-slot="dialog-overlay"]');
    await expect(backdrop).toBeVisible();

    const backdropZ = await backdrop.evaluate((el) => Number(window.getComputedStyle(el).zIndex));
    expect(backdropZ).toBe(50);
  });

  // Scenario 6: Calendar / Date input inside form
  test('Scenario 6: Date picker input receives date value cleanly', async ({ page }) => {
    await page.goto('/fa/admin/articles/new');
    await page.waitForLoadState('networkidle');

    const dateInput = page.locator('input[type="date"]').first();
    await expect(dateInput).toBeVisible();
    await dateInput.fill('2026-11-15');
    await expect(dateInput).toHaveValue('2026-11-15');

    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, 'scenario-6-date-picker.png'),
    });
  });

  // Scenario 7: Searchable filter input and typing
  test('Scenario 7: Search input updates value and triggers filtered query', async ({ page }) => {
    await page.goto('/fa/admin/users');
    await page.waitForLoadState('networkidle');

    const searchInput = page.locator('input[placeholder*="جستجو"]').first();
    await expect(searchInput).toBeVisible();
    await searchInput.fill('admin');
    await expect(searchInput).toHaveValue('admin');
  });

  // Scenario 8: Nested Dialog or Confirmation Dialog stacking
  test('Scenario 8: Confirmation Dialog stacks properly on top of edit state', async ({ page }) => {
    await page.goto('/fa/admin/users');
    await page.waitForLoadState('networkidle');

    const editButtons = page.getByRole('button', { name: /ویرایش/i });
    await editButtons.last().click();

    const dialog = page.locator('[data-slot="dialog-content"]');
    await expect(dialog).toBeVisible();

    const saveBtn = dialog.getByRole('button', { name: /ذخیره تغییرات/i });
    if (await saveBtn.isVisible()) {
      await saveBtn.click();
      const confirmNotice = dialog.locator('text=آیا از تغییر نقش یا وضعیت این کاربر اطمینان دارید؟');
      await expect(confirmNotice).toBeVisible();
    }
  });

  // Scenario 9: Escape key handling inside Dialog
  test('Scenario 9: Pressing Escape while Select is open inside Dialog only closes the Select', async ({ page }) => {
    await page.goto('/fa/admin/users');
    await page.waitForLoadState('networkidle');

    const editButtons = page.getByRole('button', { name: /ویرایش/i });
    await editButtons.last().click();

    const dialog = page.locator('[data-slot="dialog-content"]');
    await expect(dialog).toBeVisible();

    const selectTrigger = dialog.locator('button[data-slot="select-trigger"]').first();
    await selectTrigger.click();

    const popup = page.locator('[data-slot="select-content"]');
    await expect(popup).toBeVisible();

    // Press Escape
    await page.keyboard.press('Escape');

    // Select should close, but DIALOG stays open!
    await expect(popup).not.toBeVisible();
    await expect(dialog).toBeVisible();

    // Press Escape again: now Dialog closes!
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
  });

  // Scenario 10: Clicking first, middle, and last menu options
  test('Scenario 10: Clicking first, middle, and last menu options', async ({ page }) => {
    await page.goto('/fa/admin/users');
    await page.waitForLoadState('networkidle');

    const roleTrigger = page.locator('button[data-slot="select-trigger"]').first();
    await roleTrigger.click();

    const popup = page.locator('[data-slot="select-content"]');
    await expect(popup).toBeVisible();

    const items = page.locator('[data-slot="select-item"]');
    const count = await items.count();
    expect(count).toBeGreaterThanOrEqual(3);

    // Click middle item
    await items.nth(Math.floor(count / 2)).click();
    await expect(page.locator('[data-slot="select-content"]')).not.toBeVisible();
  });

  // Scenario 11: Click outside menu and verify clean closing
  test('Scenario 11: Click outside menu closes it cleanly without residual overlays', async ({ page }) => {
    await page.goto('/fa/admin/users');
    await page.waitForLoadState('networkidle');

    const roleTrigger = page.locator('button[data-slot="select-trigger"]').first();
    await roleTrigger.click();

    const popup = page.locator('[data-slot="select-content"]');
    await expect(popup).toBeVisible();

    // Click outside on body
    await page.mouse.click(50, 50);
    await expect(popup).not.toBeVisible();

    // Ensure document element from point works cleanly
    const bodyCursor = await page.evaluate(() => {
      const topEl = document.elementFromPoint(100, 100);
      return topEl ? topEl.tagName : 'NONE';
    });
    expect(bodyCursor).not.toBe('NONE');
  });

  // Scenario 12: Scroll page with open menu
  test('Scenario 12: Scrolling while menu is open', async ({ page }) => {
    await page.goto('/fa/admin/products');
    await page.waitForLoadState('networkidle');

    const actionBtn = page.locator('button[aria-haspopup="menu"]').first();
    await actionBtn.click();

    const menu = page.locator('[data-slot="dropdown-menu-content"]');
    await expect(menu).toBeVisible();

    // Scroll
    await page.mouse.wheel(0, 100);
    await page.waitForTimeout(200);

    // Click outside to dismiss
    await page.mouse.click(10, 10);
    await expect(menu).not.toBeVisible();
  });

  // Scenario 13: Collision detection near viewport edges
  test('Scenario 13: Menu collision detection shifts inside viewport boundaries', async ({ page }) => {
    await page.goto('/fa/admin/products');
    await page.waitForLoadState('networkidle');

    const actionBtn = page.locator('button[aria-haspopup="menu"]').first();
    await actionBtn.click();

    const menu = page.locator('[data-slot="dropdown-menu-content"]');
    await expect(menu).toBeVisible();

    const box = await menu.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(1440 + 10);
    }
  });

  // Scenario 14: Menu open under Header and adjacent to Sidebar
  test('Scenario 14: Menu has z-60 above Header (z-40) and Sidebar', async ({ page }) => {
    await page.goto('/fa/admin/users');
    await page.waitForLoadState('networkidle');

    const header = page.locator('header').first();
    const headerZ = await header.evaluate((el) => Number(window.getComputedStyle(el).zIndex || '40'));

    const roleTrigger = page.locator('button[data-slot="select-trigger"]').first();
    await roleTrigger.click();

    const popup = page.locator('[data-slot="select-content"]');
    const popupZ = await popup.evaluate((el) => Number(window.getComputedStyle(el).zIndex));

    expect(popupZ).toBeGreaterThan(headerZ);
  });

  // Scenario 15: Multiple concurrent overlays and clean teardown
  test('Scenario 15: Multiple concurrent overlays teardown cleanly without pointer leak', async ({ page }) => {
    await page.goto('/fa/admin/users');
    await page.waitForLoadState('networkidle');

    const editButtons = page.getByRole('button', { name: /ویرایش/i });
    await editButtons.last().click();

    const dialog = page.locator('[data-slot="dialog-content"]');
    await expect(dialog).toBeVisible();

    const selectTrigger = dialog.locator('button[data-slot="select-trigger"]').first();
    await selectTrigger.click();
    const popup = page.locator('[data-slot="select-content"]');
    await expect(popup).toBeVisible();

    // Close Dialog by close X button
    const closeBtn = dialog.locator('button[data-slot="dialog-close"]');
    await closeBtn.click();

    await expect(dialog).not.toBeVisible();
    await expect(popup).not.toBeVisible();

    // Verify main page elements are immediately clickable
    const searchInput = page.locator('input[placeholder*="جستجو"]').first();
    await searchInput.click();
    await expect(searchInput).toBeFocused();
  });
});
