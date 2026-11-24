import { Page } from '@playwright/test';
import * as path from 'path';
import { getLiveTokens } from './auth-token';

export const SCREENSHOTS_DIR = path.resolve(
  __dirname,
  '../../docs/reports/phase-12.34-screenshots'
);

let cachedTokens: { access: string; refresh: string } | null = null;

export function getCachedAdminTokens() {
  if (!cachedTokens) {
    cachedTokens = getLiveTokens();
  }
  return cachedTokens;
}

export async function setupAdminSession(page: Page) {
  const tokens = getCachedAdminTokens();

  // Inject valid real Django JWT tokens into browser localStorage before page scripts execute
  await page.addInitScript((toks) => {
    if (!window.sessionStorage.getItem('__skip_auth_init__')) {
      window.localStorage.setItem('access_token', toks.access);
      window.localStorage.setItem('refresh_token', toks.refresh);
    }
  }, tokens);
}
