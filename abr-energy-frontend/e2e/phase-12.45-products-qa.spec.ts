import { test, expect, type Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { getLiveTokens } from './auth-token';

const MODE = process.env.PHASE1245_MODE === 'after' ? 'after' : 'before';
const REPORT_ROOT = path.resolve(__dirname, '../../docs/reports/phase-12.45');
const SCREENSHOT_DIR = path.join(REPORT_ROOT, MODE);
const EVIDENCE_DIR = path.join(REPORT_ROOT, 'evidence');

const LOCALES = [
  { code: 'fa', rtl: true },
  { code: 'en', rtl: false },
  { code: 'ar', rtl: true },
] as const;

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

interface PageAudit {
  route: string;
  locale: string;
  viewport: string;
  dir: string | null;
  expectedDir: string;
  horizontalOverflow: boolean;
  hasErrorState: boolean;
  brokenImages: string[];
  consoleErrors: string[];
  pageErrors: string[];
  badBrandMatches: string[];
  rawTranslationKeys: string[];
  screenshot: string;
}

async function discoverSlugs(page: Page): Promise<{ productSlug: string | null; categorySlug: string | null }> {
  await page.goto('/fa/products', { waitUntil: 'networkidle' });
  await page.locator('article a[href*="/products/"]').first().waitFor({ state: 'visible', timeout: 15000 });

  const productSlug = await page.evaluate(() => {
    const links = Array.from(document.querySelectorAll('a[href*="/products/"]'));
    for (const a of links) {
      const href = a.getAttribute('href') || '';
      const m = href.match(/\/products\/([^/?#]+)$/);
      if (m && m[1] !== 'category') return decodeURIComponent(m[1]);
    }
    return null;
  });

  const categorySlug = await page.evaluate(() => {
    const links = Array.from(document.querySelectorAll('a[href*="/products/category/"]'));
    for (const a of links) {
      const href = a.getAttribute('href') || '';
      const m = href.match(/\/products\/category\/([^/?#]+)$/);
      if (m) return decodeURIComponent(m[1]);
    }
    return null;
  });

  return { productSlug, categorySlug };
}

async function auditViewport(
  page: Page,
  route: string,
  locale: string,
  rtl: boolean,
  viewportName: string,
  screenshotPath: string,
  consoleErrors: string[],
  pageErrors: string[],
): Promise<PageAudit> {
  await page.waitForTimeout(350);

  // Scroll down briefly to trigger ScrollReveal animations, then back to top
  await page.evaluate(async () => {
    window.scrollTo(0, document.body.scrollHeight / 2);
    await new Promise((r) => setTimeout(r, 200));
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 350));
  });

  const metrics = await page.evaluate(() => {
    const dir = document.documentElement.getAttribute('dir');
    const horizontalOverflow = document.documentElement.scrollWidth > window.innerWidth + 1;
    const imgs = Array.from(document.querySelectorAll('img'));
    const brokenImages = imgs
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.getAttribute('src') || img.alt || 'unknown');

    const text = document.body.innerText || '';
    const hasErrorState = /خطایی رخ داد|محدودیت درخواست|An error occurred|Failed to load|حدث خطأ/i.test(text);
    const badBrandMatches = Array.from(new Set(text.match(/\b(?:AbrEnergy|ABRENERGY)\b/g) || []));
    const rawTranslationKeys = Array.from(
      new Set(text.match(/\b(?:products|common|admin|dashboard)\.[a-z0-9_]+\b/g) || []),
    );

    return { dir, horizontalOverflow, hasErrorState, brokenImages, badBrandMatches, rawTranslationKeys };
  });

  await page.screenshot({ path: screenshotPath, fullPage: true });

  return {
    route,
    locale,
    viewport: viewportName,
    dir: metrics.dir,
    expectedDir: rtl ? 'rtl' : 'ltr',
    horizontalOverflow: metrics.horizontalOverflow,
    hasErrorState: metrics.hasErrorState,
    brokenImages: metrics.brokenImages,
    consoleErrors: [...consoleErrors],
    pageErrors: [...pageErrors],
    badBrandMatches: metrics.badBrandMatches,
    rawTranslationKeys: metrics.rawTranslationKeys,
    screenshot: path.relative(REPORT_ROOT, screenshotPath).replace(/\\/g, '/'),
  };
}

test.describe(`Phase 12.45 Products & Catalog QA (${MODE})`, () => {
  test.setTimeout(300000);

  test('Capture screenshots and audit all product routes across locales & viewports', async ({ page }) => {
    ensureDir(SCREENSHOT_DIR);
    ensureDir(EVIDENCE_DIR);
    for (const vp of VIEWPORTS) {
      ensureDir(path.join(SCREENSHOT_DIR, vp.name));
    }

    const { access } = getLiveTokens();
    await page.route('**://localhost:8000/api/**', async (route) => {
      const req = route.request();
      if (req.method() === 'OPTIONS') {
        await route.continue();
        return;
      }
      await route.continue({ headers: { ...req.headers(), authorization: `Bearer ${access}` } });
    });
    await page.route('**://127.0.0.1:8000/api/**', async (route) => {
      const req = route.request();
      if (req.method() === 'OPTIONS') {
        await route.continue();
        return;
      }
      await route.continue({ headers: { ...req.headers(), authorization: `Bearer ${access}` } });
    });

    const { productSlug, categorySlug } = await discoverSlugs(page);
    expect(productSlug, 'Expected at least one real product slug in catalog').toBeTruthy();
    expect(categorySlug, 'Expected at least one real category slug in catalog').toBeTruthy();

    const routes = [
      { key: 'products-list', path: '/products' },
      { key: 'categories-index', path: '/products/category' },
      { key: 'category-detail', path: `/products/category/${categorySlug}` },
      { key: 'product-detail', path: `/products/${productSlug}` },
    ];

    const audits: PageAudit[] = [];

    for (const loc of LOCALES) {
      for (const r of routes) {
        const consoleErrors: string[] = [];
        const pageErrors: string[] = [];
        const onConsole = (msg: import('@playwright/test').ConsoleMessage) => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        };
        const onPageError = (err: Error) => {
          pageErrors.push(err.message);
        };
        page.on('console', onConsole);
        page.on('pageerror', onPageError);

        await page.setViewportSize({ width: VIEWPORTS[0].width, height: VIEWPORTS[0].height });
        const fullPath = `/${loc.code}${r.path}`;
        await page.goto(fullPath, { waitUntil: 'networkidle' });
        await page.waitForTimeout(500);

        for (const vp of VIEWPORTS) {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          const screenshotPath = path.join(SCREENSHOT_DIR, vp.name, `${loc.code}-${r.key}.png`);
          const audit = await auditViewport(
            page,
            fullPath,
            loc.code,
            loc.rtl,
            vp.name,
            screenshotPath,
            consoleErrors,
            pageErrors,
          );
          expect(audit.hasErrorState, `Unexpected error state on ${fullPath} (${vp.name})`).toBe(false);
          audits.push(audit);
        }

        page.off('console', onConsole);
        page.off('pageerror', onPageError);
      }
    }

    // Interactive functional QA on desktop /fa/products
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/fa/products', { waitUntil: 'networkidle' });
    await page.locator('article').first().waitFor({ state: 'visible', timeout: 15000 });

    const initialCards = await page.locator('article').count();

    // Test search input
    const searchInput = page.locator('input[type="search"]');
    await searchInput.fill('اینورتر');
    await page.waitForTimeout(700);
    await page.waitForLoadState('networkidle');
    const afterSearchUrl = page.url();
    const afterSearchCards = await page.locator('article').count();

    // Clear filters
    const clearBtn = page.getByRole('button', { name: /پاک کردن|حذف فیلتر/i });
    if (await clearBtn.isVisible().catch(() => false)) {
      await clearBtn.click();
      await page.waitForTimeout(600);
      await page.waitForLoadState('networkidle');
    } else {
      await searchInput.fill('');
      await page.waitForTimeout(600);
    }

    // Test ordering select
    const orderingSelect = page.locator('select').nth(1);
    await orderingSelect.selectOption('-created_at');
    await page.waitForTimeout(600);
    await page.waitForLoadState('networkidle');
    const afterSortUrl = page.url();

    // Test featured switch
    const featuredSwitch = page.getByRole('switch');
    await featuredSwitch.click();
    await page.waitForTimeout(600);
    await page.waitForLoadState('networkidle');
    const afterFeaturedUrl = page.url();
    const afterFeaturedCards = await page.locator('article').count();

    // Test product detail link navigation
    await page.goto('/fa/products', { waitUntil: 'networkidle' });
    await page.locator('article a[href*="/products/"]').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.locator('article a[href*="/products/"]').first().click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
    const navigatedUrl = page.url();

    const report = {
      mode: MODE,
      timestamp: new Date().toISOString(),
      discoveredSlugs: { productSlug, categorySlug },
      totalScreenshots: audits.length,
      audits,
      interactiveQa: {
        initialCards,
        afterSearchUrl,
        afterSearchCards,
        afterSortUrl,
        afterFeaturedUrl,
        afterFeaturedCards,
        navigatedUrl,
      },
    };

    fs.writeFileSync(
      path.join(EVIDENCE_DIR, `${MODE}-audit.json`),
      JSON.stringify(report, null, 2),
      'utf-8',
    );
  });
});
