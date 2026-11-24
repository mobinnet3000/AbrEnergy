import { test, expect } from '@playwright/test';
import * as path from 'path';
import { setupAdminSession } from './test-helpers';
import { getLiveTokens, queryDb } from './auth-token';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-12.35.3/screenshots');

test.describe('PHASE 12.35.3 — Authoritative Browser CRUD & Full Lifecycle Verification', () => {

  test('01: Product Category Real CRUD — Create, DB Persistence, Reload, Edit, and Delete', async ({ page }) => {
    await setupAdminSession(page);

    const testId = Date.now().toString().slice(-6);
    const initialTitle = `دسته فاز ۱۲.۳۵.۳ کد ${testId}`;
    const initialSlug = `cat-12-35-3-${testId}`;
    const initialDesc = `توضیحات تست ریل فاز ۱۲.۳۵.۳ برای دسته ${testId}`;
    const updatedTitle = `دسته فاز ۱۲.۳۵.۳ کد ${testId} ویرایش‌شده`;

    // 1. Navigate to Category Creation Form
    await page.goto('/fa/admin/products/categories/new');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('form')).toBeVisible();

    // 2. Fill form
    const titleInput = page.locator('input[dir="auto"]').first();
    await titleInput.fill(initialTitle);

    const slugInput = page.locator('input[dir="ltr"]').first();
    await slugInput.fill(initialSlug);

    const descInput = page.locator('textarea[dir="auto"]').first();
    await descInput.fill(initialDesc);

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'phase-12.35.3-cat-01-form-filled.png') });

    // 3. Submit and intercept 201 Created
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

    console.log(`[CRUD 12.35.3] Created Category ID: ${createdCatId}`);

    // 4. Verify persistence in Database via Django ORM
    const checkCreatedPy = `from apps.products.models import ProductCategory; c = ProductCategory.objects.filter(id='${createdCatId}').first(); print('DB_CHECK:' + str(bool(c)) + ':::' + (c.translations.filter(language='fa').first().title if c else 'NONE'))`;
    const checkCreatedOut = queryDb(checkCreatedPy);
    expect(checkCreatedOut).toContain('DB_CHECK:True:::' + initialTitle);

    // 5. Navigate to list and verify reload visibility
    await page.goto('/fa/admin/products/categories');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');

    await expect(page.locator(`text=${initialTitle}`).first()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'phase-12.35.3-cat-02-created-persisted.png') });

    // 6. Navigate to Edit Page and Update
    await page.goto(`/fa/admin/products/categories/${createdCatId}/edit`);
    await page.waitForLoadState('networkidle');

    const editTitleInput = page.locator('input[dir="auto"]').first();
    await editTitleInput.fill(updatedTitle);

    const updatePromise = page.waitForResponse(
      (resp) => resp.url().includes(`/api/v1/admin/product-categories/${createdCatId}/`) && resp.request().method() === 'PATCH'
    );
    const saveBtn = page.locator('button[type="submit"]').first();
    await saveBtn.click();

    const updateResp = await updatePromise;
    expect(updateResp.status()).toBe(200);

    // 7. Verify update in Database
    const checkUpdatedPy = `from apps.products.models import ProductCategory; c = ProductCategory.objects.filter(id='${createdCatId}').first(); print('DB_UPDATED:' + (c.translations.filter(language='fa').first().title if c else 'NONE'))`;
    const checkUpdatedOut = queryDb(checkUpdatedPy);
    expect(checkUpdatedOut).toContain('DB_UPDATED:' + updatedTitle);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'phase-12.35.3-cat-03-updated.png') });

    // 8. Delete Category
    await page.goto(`/fa/admin/products/categories/${createdCatId}/edit`);
    await page.waitForLoadState('networkidle');

    const deletePromise = page.waitForResponse(
      (resp) => resp.url().includes(`/api/v1/admin/product-categories/${createdCatId}/`) && resp.request().method() === 'DELETE'
    );

    const deleteBtn = page.locator('button:has-text("حذف"), button:has-text("Delete")').first();
    await deleteBtn.click();

    const confirmDeleteBtn = page.locator('[role="dialog"] button:has-text("حذف"), [role="dialog"] button:has-text("Delete")').last();
    await confirmDeleteBtn.click();

    const deleteResp = await deletePromise;
    expect(deleteResp.status()).toBe(204);

    // 9. Verify deletion from Database
    const checkDeletedPy = `from apps.products.models import ProductCategory; print('DB_EXISTS:' + str(ProductCategory.objects.filter(id='${createdCatId}').exists()))`;
    const checkDeletedOut = queryDb(checkDeletedPy);
    expect(checkDeletedOut).toContain('DB_EXISTS:False');

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'phase-12.35.3-cat-04-deleted.png') });
  });

  test('02: Article Real CRUD — Full Lifecycle (Create, DB Check, Update All Fields, DB Verify, Reload, Delete)', async ({ page }) => {
    await setupAdminSession(page);

    const testId = Date.now().toString().slice(-6);
    const initialTitle = `مقاله فاز ۱۲.۳۵.۳ کد ${testId}`;
    const initialSlug = `art-12-35-3-${testId}`;
    const initialSummary = `خلاصه اولیه مقاله فاز ۱۲.۳۵.۳ کد ${testId}`;
    const initialContent = `<p>محتوای متنی اولیه مقاله آزمایشی فاز ۱۲.۳۵.۳ با تگ پاراگراف.</p>`;

    const updatedTitle = `مقاله فاز ۱۲.۳۵.۳ کد ${testId} ویرایش‌شده`;
    const updatedSlug = `art-12-35-3-${testId}-updated`;
    const updatedSummary = `خلاصه ویرایش‌شده و به‌روزشده مقاله ${testId} در فاز ۱۲.۳۵.۳`;
    const updatedContent = `<p>محتوای به‌روزشده و ویرایش‌شده مقاله با متن <strong>برجسته</strong> و توضیحات تکمیلی.</p>`;

    // 1. Navigate to Article Creation Form
    await page.goto('/fa/admin/articles/new');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('input[placeholder="Article title"]')).toBeVisible();

    // 2. Fill Create Form
    await page.locator('input[placeholder="Article title"]').fill(initialTitle);
    await page.locator('input[placeholder="article-slug"]').fill(initialSlug);
    await page.locator('textarea[placeholder="Brief description"]').fill(initialSummary);

    const proseEditor = page.locator('.ProseMirror').first();
    if (await proseEditor.isVisible()) {
      await proseEditor.click();
      await page.keyboard.type('محتوای متنی اولیه مقاله آزمایشی فاز ۱۲.۳۵.۳ با تگ پاراگراف.');
    }

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'phase-12.35.3-art-01-form-filled.png') });

    // 3. Submit Form and intercept 201 Created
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

    console.log(`[CRUD 12.35.3] Created Article ID: ${createdArticleId}`);

    // 4. Verify initial creation in PostgreSQL
    const checkArticlePy = `from apps.articles.models import Article; a = Article.objects.filter(id='${createdArticleId}').first(); t = a.translations.filter(language='fa').first() if a else None; print('DB_ART_INIT:' + str(bool(a)) + ':::' + (t.title if t else '') + ':::' + (t.slug if t else '') + ':::' + (t.short_description if t else ''))`;
    const checkArticleOut = queryDb(checkArticlePy);
    expect(checkArticleOut).toContain('DB_ART_INIT:True:::' + initialTitle + ':::' + initialSlug + ':::' + initialSummary);

    // 5. Navigate to articles list & verify visibility
    await page.goto('/fa/admin/articles');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');

    await expect(page.locator(`text=${initialTitle}`).first()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'phase-12.35.3-art-02-created-persisted.png') });

    // 6. Open Article Editor for UPDATE
    await page.goto(`/fa/admin/articles/${createdArticleId}/edit`);
    await page.waitForLoadState('networkidle');

    // Wait for the form fields to be populated
    const titleLocator = page.locator('input').first();
    await expect(titleLocator).toHaveValue(initialTitle);

    // Update Title
    await titleLocator.fill(updatedTitle);

    // Update Slug (second input in form)
    const slugLocator = page.locator('input').nth(1);
    if (await slugLocator.isVisible()) {
      await slugLocator.fill(updatedSlug);
    }

    // Update Short Description (first textarea)
    const summaryLocator = page.locator('textarea').first();
    if (await summaryLocator.isVisible()) {
      await summaryLocator.fill(updatedSummary);
    }

    // Update Rich-Text Content
    const editProse = page.locator('.ProseMirror').first();
    if (await editProse.isVisible()) {
      await editProse.click();
      await page.keyboard.press('Control+A');
      await page.keyboard.type('محتوای به‌روزشده و ویرایش‌شده مقاله با متن برجسته و توضیحات تکمیلی.');
    }

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'phase-12.35.3-art-03-editor-updated.png') });

    // 7. Save changes and intercept PATCH response (200 OK)
    const updatePromise = page.waitForResponse(
      (resp) => resp.url().includes(`/api/v1/admin/articles/${createdArticleId}/`) && resp.request().method() === 'PATCH'
    );

    const saveChangesBtn = page.locator('button:has-text("ذخیره تغییرات"), button:has-text("Save Changes")').first();
    await saveChangesBtn.click();

    const updateResp = await updatePromise;
    expect(updateResp.status()).toBe(200);

    // 8. Verify all updated fields in PostgreSQL
    const checkUpdatedPy = `from apps.articles.models import Article; a = Article.objects.filter(id='${createdArticleId}').first(); t = a.translations.filter(language='fa').first() if a else None; print('DB_ART_UPDATED:' + (t.title if t else '') + ':::' + (t.slug if t else '') + ':::' + (t.short_description if t else ''))`;
    const checkUpdatedOut = queryDb(checkUpdatedPy);
    expect(checkUpdatedOut).toContain('DB_ART_UPDATED:' + updatedTitle + ':::' + updatedSlug + ':::' + updatedSummary);

    // 9. Reload article editor and verify updated content in browser
    await page.goto(`/fa/admin/articles/${createdArticleId}/edit`);
    await page.waitForLoadState('networkidle');

    await expect(page.locator('input').first()).toHaveValue(updatedTitle);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'phase-12.35.3-art-04-reloaded-updated.png') });

    // 10. Delete Article (register dialog accept handler BEFORE clicking delete)
    page.once('dialog', (dialog) => {
      console.log(`[CRUD 12.35.3] Confirming dialog: ${dialog.message()}`);
      dialog.accept();
    });

    const deletePromise = page.waitForResponse(
      (resp) => resp.url().includes(`/api/v1/admin/articles/${createdArticleId}/`) && resp.request().method() === 'DELETE'
    );

    const deleteBtn = page.locator('button:has-text("حذف"), button:has-text("Delete")').first();
    await deleteBtn.click();

    const deleteResp = await deletePromise;
    expect(deleteResp.status()).toBe(204);

    // 11. Verify deletion from PostgreSQL
    const checkDeletedPy = `from apps.articles.models import Article; print('DB_ART_DELETED:' + str(not Article.objects.filter(id='${createdArticleId}').exists()))`;
    const checkDeletedOut = queryDb(checkDeletedPy);
    expect(checkDeletedOut).toContain('DB_ART_DELETED:True');

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'phase-12.35.3-art-05-deleted.png') });
  });

  test('03: Role-Based Authorization Enforcement — Customer token blocked from Admin mutations', async ({ page }) => {
    const customerTokens = getLiveTokens('customer@abrenv.com');

    await page.addInitScript((toks) => {
      window.localStorage.setItem('access_token', toks.access);
      window.localStorage.setItem('refresh_token', toks.refresh);
    }, customerTokens);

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
              fa: { title: 'غیرمجاز', slug: 'unauthorized-category-12-35-3' }
            }
          }),
        });
        return { status: res.status };
      } catch (e: unknown) {
        return { error: (e as Error).message };
      }
    }, customerTokens.access);

    expect(forbiddenResult.status).toBe(403);

    // Verify DB was NOT modified
    const checkUnauthorizedPy = `from apps.products.models import ProductCategory; print('EXISTS_UNAUTH:' + str(ProductCategory.objects.filter(translations__slug='unauthorized-category-12-35-3').exists()))`;
    const checkUnauthorizedOut = queryDb(checkUnauthorizedPy);
    expect(checkUnauthorizedOut).toContain('EXISTS_UNAUTH:False');

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'phase-12.35.3-unauth-01-blocked-403.png') });
  });

});
