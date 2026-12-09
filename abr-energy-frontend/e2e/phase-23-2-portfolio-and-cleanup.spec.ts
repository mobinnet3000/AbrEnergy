import { test, expect } from '@playwright/test';

const EVIDENCE_DIR = '../docs/reports/phase-23.2/evidence';
const HIDDEN_PATH = '/creator/ilia-jamali';

test.describe('Phase 23.2 — Homepage Cleanup & Hidden Portfolio Easter Egg', () => {
  test('Homepage hero has removed AbarEnergy • PV / EPC and SOLAR ARCHITECTURE across locales', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/fa', { waitUntil: 'networkidle' });

    const showcase = page.getByTestId('hero-showcase');
    await expect(showcase).toBeVisible();
    await expect(page.locator('text=SOLAR ARCHITECTURE')).toHaveCount(0);
    // Ensure the hero showcase container does not contain the removed badge text
    const heroSectionText = await page.locator('main').first().innerText();
    expect(heroSectionText).not.toContain('SOLAR ARCHITECTURE');
    expect(heroSectionText).not.toContain('AbarEnergy • PV / EPC');
    await page.screenshot({ path: `${EVIDENCE_DIR}/02-after-home-hero-fa.png` });

    await page.goto('/ar', { waitUntil: 'networkidle' });
    expect(await page.locator('main').first().innerText()).not.toContain('SOLAR ARCHITECTURE');
    await page.screenshot({ path: `${EVIDENCE_DIR}/03-after-home-hero-ar.png` });

    await page.goto('/en', { waitUntil: 'networkidle' });
    expect(await page.locator('main').first().innerText()).not.toContain('SOLAR ARCHITECTURE');
    await page.screenshot({ path: `${EVIDENCE_DIR}/04-after-home-hero-en.png` });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/fa', { waitUntil: 'networkidle' });
    await page.screenshot({ path: `${EVIDENCE_DIR}/05-after-home-hero-mobile-390.png` });
  });

  test('Hidden route is absent from navigation, footer, and sitemap, and blocks direct URL access', async ({ page, request }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/fa', { waitUntil: 'networkidle' });

    const navLinks = await page.locator('header a, footer a').evaluateAll((els) =>
      els.map((e) => e.getAttribute('href') || ''),
    );
    for (const href of navLinks) {
      expect(href).not.toContain(HIDDEN_PATH);
    }
    expect(await page.locator(`a[href*="${HIDDEN_PATH}"]`).count()).toBe(0);

    const sitemapRes = await request.get('/sitemap.xml');
    if (sitemapRes.ok()) {
      const sitemapText = await sitemapRes.text();
      expect(sitemapText).not.toContain(HIDDEN_PATH);
    }

    // Direct URL access must be blocked and redirect to Home
    await page.goto(`/fa${HIDDEN_PATH}`, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/fa\/?$/);
    await expect(page.getByTestId('hidden-portfolio-page')).toHaveCount(0);
  });

  test('10-click Home Easter Egg rules: 9 clicks stay, 10th unlocks, refresh locks, logo & interruption reset', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/fa', { waitUntil: 'networkidle' });

    const homeLink = page.locator('header nav a[data-home-nav-link="true"]').first();
    await expect(homeLink).toBeVisible();

    // 1. 10 clicks on BrandLogo must NOT open portfolio
    const logoLink = page.getByTestId('site-header').locator('a').first();
    for (let i = 0; i < 10; i++) {
      await logoLink.click();
    }
    await expect(page.getByTestId('hidden-portfolio-page')).toHaveCount(0);

    // 2. 9 clicks on Home + 1 click on Contact + 1 click on Home must NOT open portfolio
    for (let i = 0; i < 9; i++) {
      await homeLink.click();
    }
    await expect(page.getByTestId('hidden-portfolio-page')).toHaveCount(0);

    await page.locator('header nav a[href="/fa/contact"], header nav a[href="/contact"]').first().click();
    await page.waitForLoadState('networkidle');
    await homeLink.click();
    await expect(page.getByTestId('hidden-portfolio-page')).toHaveCount(0);

    // 3. Language switch resets counter
    await page.goto('/fa', { waitUntil: 'networkidle' });
    for (let i = 0; i < 9; i++) {
      await homeLink.click();
    }
    await page.goto('/en', { waitUntil: 'networkidle' });
    await page.locator('header nav a[data-home-nav-link="true"]').first().click();
    await expect(page.getByTestId('hidden-portfolio-page')).toHaveCount(0);

    // 4. Exactly 10 consecutive Home clicks on /fa unlocks the portfolio
    await page.goto('/fa', { waitUntil: 'networkidle' });
    const faHome = page.locator('header nav a[data-home-nav-link="true"]').first();
    for (let i = 0; i < 9; i++) {
      await faHome.click();
      await expect(page.getByTestId('hidden-portfolio-page')).toHaveCount(0);
    }
    await faHome.click();

    await expect(page).toHaveURL(/\/fa\/creator\/ilia-jamali$/);
    const portfolio = page.getByTestId('hidden-portfolio-page');
    await expect(portfolio).toBeVisible();
    await expect(portfolio).toContainText('ILIA JAMALI');
    await expect(portfolio).toContainText('این وب‌سایت توسط ایلیا جمالی طراحی و توسعه داده شده است.');

    // Verify portrait image actually loaded
    const imgLoaded = await portfolio.locator('img').evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0);
    expect(imgLoaded).toBe(true);

    // Verify social links
    const ig = page.getByTestId('portfolio-social-instagram');
    const gh = page.getByTestId('portfolio-social-github');
    const li = page.getByTestId('portfolio-social-linkedin');
    await expect(ig).toHaveAttribute('href', 'https://www.instagram.com/iliajey/');
    await expect(ig).toHaveAttribute('target', '_blank');
    await expect(ig).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(gh).toHaveAttribute('href', 'https://github.com/iliajey');
    await expect(gh).toHaveAttribute('target', '_blank');
    await expect(gh).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(li).toHaveAttribute('href', 'https://www.linkedin.com/in/ilia-jamali-579878232/');
    await expect(li).toHaveAttribute('target', '_blank');
    await expect(li).toHaveAttribute('rel', 'noopener noreferrer');

    await page.screenshot({ path: `${EVIDENCE_DIR}/06-portfolio-fa-1440.png` });

    // 5. Refresh after unlocking must reject and redirect to Home
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/fa\/?$/);
    await expect(page.getByTestId('hidden-portfolio-page')).toHaveCount(0);
  });

  test('Mobile (390px) 10-click Home Easter Egg & EN/AR portfolio verification', async ({ page }) => {
    // Mobile 390px
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/fa', { waitUntil: 'networkidle' });

    await page.getByTestId('mobile-menu-toggle').click();
    const mobileHome = page.locator('nav[aria-label="Mobile navigation"] a[data-home-nav-link="true"]').first();
    await expect(mobileHome).toBeVisible();

    for (let i = 0; i < 9; i++) {
      await mobileHome.click();
      await expect(page.getByTestId('hidden-portfolio-page')).toHaveCount(0);
    }
    await mobileHome.click();
    await expect(page).toHaveURL(/\/fa\/creator\/ilia-jamali$/);
    await expect(page.getByTestId('hidden-portfolio-page')).toBeVisible();
    await page.screenshot({ path: `${EVIDENCE_DIR}/07-portfolio-mobile-390.png` });

    // Desktop EN
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/en', { waitUntil: 'networkidle' });
    const enHome = page.locator('header nav a[data-home-nav-link="true"]').first();
    for (let i = 0; i < 10; i++) {
      await enHome.click();
    }
    await expect(page).toHaveURL(/\/en\/creator\/ilia-jamali$/);
    await expect(page.getByTestId('hidden-portfolio-page')).toContainText('Designed and developed by Ilia Jamali.');
    await page.screenshot({ path: `${EVIDENCE_DIR}/08-portfolio-en-1440.png` });

    // Tablet AR (768px)
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/ar', { waitUntil: 'networkidle' });
    await page.getByTestId('mobile-menu-toggle').click();
    const arMobileHome = page.locator('nav[aria-label="Mobile navigation"] a[data-home-nav-link="true"]').first();
    for (let i = 0; i < 10; i++) {
      await arMobileHome.click();
    }
    await expect(page).toHaveURL(/\/ar\/creator\/ilia-jamali$/);
    await expect(page.getByTestId('hidden-portfolio-page')).toBeVisible();
    await page.screenshot({ path: `${EVIDENCE_DIR}/09-portfolio-ar-tablet-768.png` });
  });
});
