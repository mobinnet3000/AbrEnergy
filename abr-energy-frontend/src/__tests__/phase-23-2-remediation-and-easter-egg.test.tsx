import { describe, it, expect, beforeEach } from 'vitest';
import {
  REQUIRED_HOME_CLICKS,
  getHomeClickCount,
  isPortfolioUnlocked,
  lockPortfolio,
  registerHomeNavClick,
  resetHomeNavClicks,
} from '@/lib/creator-easter-egg';
import { adminNavSections } from '@/config/navigation';
import faLocale from '../../locales/fa.json';
import arLocale from '../../locales/ar.json';
import enLocale from '../../locales/en.json';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const p = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      return flattenKeys(v as Record<string, unknown>, p);
    }
    return [p];
  });
}

describe('Phase 23.2 — Creator Easter Egg & Remediation', () => {
  beforeEach(() => {
    lockPortfolio();
  });

  it('requires exactly 10 consecutive Home clicks to unlock and resets counter on 10th', () => {
    expect(REQUIRED_HOME_CLICKS).toBe(10);
    for (let i = 1; i <= 9; i++) {
      const res = registerHomeNavClick();
      expect(res.count).toBe(i);
      expect(res.unlockedNow).toBe(false);
      expect(isPortfolioUnlocked()).toBe(false);
    }

    const tenth = registerHomeNavClick();
    expect(tenth.count).toBe(10);
    expect(tenth.unlockedNow).toBe(true);
    expect(isPortfolioUnlocked()).toBe(true);
    expect(getHomeClickCount()).toBe(0);
  });

  it('resets consecutive chain when interrupted', () => {
    for (let i = 0; i < 9; i++) {
      registerHomeNavClick();
    }
    expect(getHomeClickCount()).toBe(9);
    resetHomeNavClicks();
    expect(getHomeClickCount()).toBe(0);

    const next = registerHomeNavClick();
    expect(next.count).toBe(1);
    expect(next.unlockedNow).toBe(false);
    expect(isPortfolioUnlocked()).toBe(false);
  });

  it('has no duplicate /admin/analytics entry in adminNavSections', () => {
    const analyticsEntries = adminNavSections
      .flatMap((s) => s.items)
      .filter((item) => item.href === '/admin/analytics');
    expect(analyticsEntries).toHaveLength(1);
  });

  it('has full key parity across fa.json, ar.json, and en.json', () => {
    const faKeys = new Set(flattenKeys(faLocale as Record<string, unknown>));
    const arKeys = new Set(flattenKeys(arLocale as Record<string, unknown>));
    const enKeys = new Set(flattenKeys(enLocale as Record<string, unknown>));

    for (const k of enKeys) {
      expect(faKeys.has(k), `Missing in fa.json: ${k}`).toBe(true);
      expect(arKeys.has(k), `Missing in ar.json: ${k}`).toBe(true);
    }
    for (const k of faKeys) {
      expect(enKeys.has(k), `Missing in en.json: ${k}`).toBe(true);
    }
  });
});
