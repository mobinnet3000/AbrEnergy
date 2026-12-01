# Phase 17 E2E Regression Analysis (`playwright.phase17.config.ts`)

## 1. Failing Scenario
- **Config**: `abr-energy-frontend/e2e/playwright.phase17.config.ts`
- **Spec**: `abr-energy-frontend/e2e/phase-17-interactive-builder.spec.ts`
- **Test**: `Desktop (1440px): All 9 Interactive Proofs, Active/Inactive Filtering, Backend Sync & PDF`
- **Failing Step**: Line 165 — `await page.getByRole('button', { name: 'غیرفعال کردن تجهیز' }).first().click();`
- **Error Reported at End of Phase 18**: `Test timeout of 90000ms exceeded.`

## 2. Root Cause Investigation (from Raw Log & Trace)
Inspecting `docs/reports/phase-18/evidence/playwright-phase17-regression.log` revealed two alternating pointer-interception causes:
1. **Fixed Header Overlap (`<header data-testid="site-header" class="fixed top-0 inset-x-0 z-40 ...">`)**:
   - The site header is fixed at `top-0` with height `h-14 md:h-16` (56px / 64px).
   - `abr-energy-frontend/src/app/globals.css` had no `scroll-padding-top` on `html`.
   - When Playwright scrolled the first `غیرفعال کردن تجهیز` button into view, it landed near `y < 64px`, directly underneath `<header data-testid="site-header">`, causing `<a href="/projects">` in the header to intercept pointer events.
2. **Base UI `<Select>` Portal Backdrop Race (`<div role="presentation" data-base-ui-inert=""></div>`)**:
   - Immediately prior to Proof 5 (line 133), Proof 3 opened the Base UI `<Select>` variant dropdown (`button[aria-label^="انتخاب مدل برای"]`) and clicked `options.nth(1)`.
   - The test only waited `waitForTimeout(300)` without asserting that the Base UI `<Select>` `listbox` had closed. Under CPU/render contention, the `data-base-ui-inert` portal overlay from Base UI's modal Select intercepted subsequent clicks.

## 3. Fixes Applied (No `force: true`, No Timeout Inflation)
1. **UI / CSS Fix (`abr-energy-frontend/src/app/globals.css`)**:
   - Added `scroll-padding-top: 5rem;` (80px) to `html` inside `@layer base` so any element scrolled into view (via user navigation, keyboard focus, or Playwright `scrollIntoViewIfNeeded()`) remains clear of the 64px fixed header.
2. **Test Synchronization Fix (`abr-energy-frontend/e2e/phase-17-interactive-builder.spec.ts`)**:
   - After selecting a variant option or pressing `Escape` in Proof 3, added `await expect(page.getByRole('listbox')).toBeHidden();` to wait for the Base UI portal to cleanly close before proceeding.

## 4. Verification & Evidence
- **Re-run Command**: `npx playwright test -c e2e/playwright.phase17.config.ts --trace on`
- **Result**: **4 passed (21.7s)**, **Exit Code: 0** (including all 3 responsive viewports: `768px`, `390px`, `360px`).
- **Evidence Files**:
  - `docs/reports/phase-18.1/evidence/playwright-phase17-regression.log`
  - `docs/reports/phase-18.1/evidence/phase17-repro-trace.zip`
  - `docs/reports/phase-18.1/evidence/phase17-fixed-trace.zip`
  - `docs/reports/phase-18.1/evidence/phase17-before.png`
  - `docs/reports/phase-18.1/evidence/phase17-after.png`
