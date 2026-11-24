import { test, expect } from '@playwright/test';
import * as path from 'path';
import { setupAdminSession } from './test-helpers';
import { getLiveTokens, queryDb } from './auth-token';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-12.35.2/screenshots');

test.describe('PHASE 12.35.2 — Real Browser-Based CRUD & Database Persistence Verification', () => {

  test('01: Category Real CRUD — Create, DB Persistence, Reload, Edit, and Delete', async ({ page }) => {
    await setupAdminSession(page);

    const testId = Date.now().toString().slice(-6);
    const initialTitle = `دسته آزمایشی فاز ${testId}`;
    const initialSlug = `cat-test-${testId}`;
    const initialDesc = `توضیحات آزمایشی دسته فاز ۱۲.۳۵.۲ کد ${testId}`;
    const updatedTitle = `دسته آزمایشی فاز ${testId} ویرایش‌شده`;

    // 1. Navigate to Category Creation Form
    await page.goto('/fa/admin/products/categories/new');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('form')).toBeVisible();

    // 2. Fill form
    // Title is the first input in form (dir="auto")
    const titleInput = page.locator('input[dir="auto"]').first();
    await titleInput.fill(initialTitle);

    // Slug is input with dir="ltr"
    const slugInput = page.locator('input[dir="ltr"]').first();
    await slugInput.fill(initialSlug);

    // Description is textarea with dir="auto"
    const descInput = page.locator('textarea[dir="auto"]').first();
    await descInput.fill(initialDesc);

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'crud-01-category-form-filled.png') });

    // 3. Set up API interception & submit
    const createPromise = page.waitForResponse(
      (resp) => resp.url().includes('/api/v1/admin/product-categories/') && resp.request().method() === 'POST'
    );

    const submitBtn = page.locator('button[type="submit"]').first();
    await submitBtn.click();

    const createResp = await createPromise;
    expect(createResp.status()).toBe(201);
    const createData = await createResp.json();
    const createdCatId = createData.id;
    expect(createdCatId).toBeTruthy();

    console.log(`[CRUD TEST] Created Category ID: ${createdCatId}`);

    // 4. Verify persistence in Database directly via Django ORM
    const checkCreatedPy = `from apps.products.models import ProductCategory; c = ProductCategory.objects.filter(id='${createdCatId}').first(); print('DB_CHECK:' + str(bool(c)) + ':::' + (c.translations.filter(language='fa').first().title if c else 'NONE'))`;
    const checkCreatedOut = queryDb(checkCreatedPy);
    expect(checkCreatedOut).toContain('DB_CHECK:True:::' + initialTitle);

    // 5. Navigate to categories list and reload page
    await page.goto('/fa/admin/products/categories');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');

    // Confirm category is visible on page
    await expect(page.locator(`text=${initialTitle}`).first()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'crud-02-category-listed-persisted.png') });

    // 6. Navigate to Edit Page
    await page.goto(`/fa/admin/products/categories/${createdCatId}/edit`);
    await page.waitForLoadState('networkidle');

    const editTitleInput = page.locator('input[dir="auto"]').first();
    await editTitleInput.fill(updatedTitle);

    // 7. Save change and intercept PATCH API response
    const updatePromise = page.waitForResponse(
      (resp) => resp.url().includes(`/api/v1/admin/product-categories/${createdCatId}/`) && resp.request().method() === 'PATCH'
    );

    const saveBtn = page.locator('button[type="submit"]').first();
    await saveBtn.click();

    const updateResp = await updatePromise;
    expect(updateResp.status()).toBe(200);

    // 8. Verify update persisted in Database
    const checkUpdatedPy = `from apps.products.models import ProductCategory; c = ProductCategory.objects.filter(id='${createdCatId}').first(); print('DB_UPDATED:' + (c.translations.filter(language='fa').first().title if c else 'NONE'))`;
    const checkUpdatedOut = queryDb(checkUpdatedPy);
    expect(checkUpdatedOut).toContain('DB_UPDATED:' + updatedTitle);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'crud-03-category-updated.png') });

    // 9. Re-open edit page and trigger deletion
    await page.goto(`/fa/admin/products/categories/${createdCatId}/edit`);
    await page.waitForLoadState('networkidle');

    const deletePromise = page.waitForResponse(
      (resp) => resp.url().includes(`/api/v1/admin/product-categories/${createdCatId}/`) && resp.request().method() === 'DELETE'
    );

    // Click Delete in PageHeader
    const deleteBtn = page.locator('button:has-text("حذف"), button:has-text("Delete")').first();
    await deleteBtn.click();

    // Confirm dialog
    const confirmDeleteBtn = page.locator('[role="dialog"] button:has-text("حذف"), [role="dialog"] button:has-text("Delete")').last();
    await confirmDeleteBtn.click();

    const deleteResp = await deletePromise;
    expect(deleteResp.status()).toBe(204);

    // 10. Verify deletion from Database
    const checkDeletedPy = `from apps.products.models import ProductCategory; print('DB_EXISTS:' + str(ProductCategory.objects.filter(id='${createdCatId}').exists()))`;
    const checkDeletedOut = queryDb(checkDeletedPy);
    expect(checkDeletedOut).toContain('DB_EXISTS:False');

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'crud-04-category-deleted.png') });
  });

  test('02: Article Real CRUD — Create, DB Persistence, Reload, Edit, and Delete', async ({ page }) => {
    await setupAdminSession(page);

    const testId = Date.now().toString().slice(-6);
    const initialTitle = `مقاله تستی فاز ${testId}`;
    const initialSlug = `art-test-${testId}`;
    const initialShortDesc = `خلاصه مقاله آزمایشی فاز ۱۲.۳۵.۲ کد ${testId}`;
    const updatedTitle = `مقاله تستی فاز ${testId} ویرایش‌شده`;

    // 1. Navigate to Article Creation Form
    await page.goto('/fa/admin/articles/new');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('input[placeholder="Article title"]')).toBeVisible();

    await page.locator('input[placeholder="Article title"]').fill(initialTitle);
    await page.locator('input[placeholder="article-slug"]').fill(initialSlug);
    await page.locator('textarea[placeholder="Brief description"]').fill(initialShortDesc);

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'crud-05-article-form-filled.png') });

    // 2. Intercept POST API response
    const createPromise = page.waitForResponse(
      (resp) => resp.url().includes('/api/v1/admin/articles/') && resp.request().method() === 'POST'
    );

    const submitBtn = page.locator('button:has-text("ذخیره"), button:has-text("ایجاد")').last();
    await submitBtn.click();

    const createResp = await createPromise;
    expect(createResp.status()).toBe(201);
    const createData = await createResp.json();
    const createdArticleId = createData.id;
    expect(createdArticleId).toBeTruthy();

    console.log(`[CRUD TEST] Created Article ID: ${createdArticleId}`);

    // 3. Verify persistence in Database
    const checkArticlePy = `from apps.articles.models import Article; a = Article.objects.filter(id='${createdArticleId}').first(); print('DB_ART:' + str(bool(a)) + ':::' + (a.translations.filter(language='fa').first().title if a else 'NONE'))`;
    const checkArticleOut = queryDb(checkArticlePy);
    expect(checkArticleOut).toContain('DB_ART:True:::' + initialTitle);

    // 4. Navigate to articles list & reload
    await page.goto('/fa/admin/articles');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');

    await expect(page.locator(`text=${initialTitle}`).first()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'crud-06-article-listed-persisted.png') });

    // 5. Edit Article
    await page.goto(`/fa/admin/articles/${createdArticleId}/edit`);
    await page.waitForLoadState('networkidle');

    const titleField = page.locator('input').first();
    await titleField.fill(updatedTitle);

    const updatePromise = page.waitForResponse(
      (resp) => resp.url().includes(`/api/v1/admin/articles/${createdArticleId}/`) && resp.request().method() === 'PATCH'
    );

    const saveChangesBtn = page.locator('button:has-text("ذخیره تغییرات"), button:has-text("Save Changes")').first();
    await saveChangesBtn.click();

    const updateResp = await updatePromise;
    expect(updateResp.status()).toBe(200);

    // 6. Verify updated title in Database
    const checkArtUpdatedPy = `from apps.articles.models import Article; a = Article.objects.filter(id='${createdArticleId}').first(); print('DB_ART_UPDATED:' + (a.translations.filter(language='fa').first().title if a else 'NONE'))`;
    const checkArtUpdatedOut = queryDb(checkArtUpdatedPy);
    expect(checkArtUpdatedOut).toContain('DB_ART_UPDATED:' + updatedTitle);

    // 7. Delete Article
    await page.goto(`/fa/admin/articles/${createdArticleId}/edit`);
    await page.waitForLoadState('networkidle');

    page.on('dialog', (dialog) => dialog.accept());

    const deletePromise = page.waitForResponse(
      (resp) => resp.url().includes(`/api/v1/admin/articles/${createdArticleId}/`) && resp.request().method() === 'DELETE'
    );

    const deleteBtn = page.locator('button:has-text("حذف"), button:has-text("Delete")').first();
    await deleteBtn.click();

    const deleteResp = await deletePromise;
    expect(deleteResp.status()).toBe(204);

    // 8. Verify deletion from Database
    const checkArtDeletedPy = `from apps.articles.models import Article; print('DB_ART_EXISTS:' + str(Article.objects.filter(id='${createdArticleId}').exists()))`;
    const checkArtDeletedOut = queryDb(checkArtDeletedPy);
    expect(checkArtDeletedOut).toContain('DB_ART_EXISTS:False');

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'crud-07-article-deleted.png') });
  });

  test('03: Role-Based Authorization Enforcement — Customer token blocked from Admin mutations', async ({ page }) => {
    // Obtain tokens for customer account
    const customerTokens = getLiveTokens('customer@abrenv.com');

    // Inject customer tokens into browser localStorage
    await page.addInitScript((toks) => {
      window.localStorage.setItem('access_token', toks.access);
      window.localStorage.setItem('refresh_token', toks.refresh);
    }, customerTokens);

    // Attempt direct API POST to admin products endpoint using browser fetch
    await page.goto('/fa/login');
    await page.waitForLoadState('networkidle');

    const forbiddenResult = await page.evaluate(async (token) => {
      try {
        const res = await fetch('http://localhost:8000/api/v1/admin/product-categories/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            translations: {
              fa: { title: 'غیرمجاز', slug: 'unauthorized-category' }
            }
          }),
        });
        return { status: res.status };
      } catch (e: unknown) {
        return { error: (e as Error).message };
      }
    }, customerTokens.access);

    expect(forbiddenResult.status).toBe(403);

    // Confirm that unauthorized payload did NOT write to DB
    const checkUnauthorizedPy = `from apps.products.models import ProductCategory; print('EXISTS_UNAUTH:' + str(ProductCategory.objects.filter(translations__slug='unauthorized-category').exists()))`;
    const checkUnauthorizedOut = queryDb(checkUnauthorizedPy);
    expect(checkUnauthorizedOut).toContain('EXISTS_UNAUTH:False');

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'crud-08-role-403-enforced.png') });
  });

});
