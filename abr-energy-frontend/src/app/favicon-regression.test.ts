import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { generateMetadata } from './layout';
import { DEFAULT_BRAND_ICONS } from '@/lib/site-metadata';

describe('Phase 12.30 — Favicon & Brand Icon Regression Suite', () => {
  const rootApp = path.resolve(__dirname);
  const publicDir = path.resolve(__dirname, '../../public');

  it('ensures official src/app/favicon.ico exists and has valid multi-res ICO binary header', () => {
    const icoPath = path.join(rootApp, 'favicon.ico');
    expect(fs.existsSync(icoPath)).toBe(true);

    const buf = fs.readFileSync(icoPath);
    expect(buf.length).toBeGreaterThan(1000);
    // ICO header signature: reserved 0x0000, type 0x0001 (ICO)
    expect(buf.readUInt16LE(0)).toBe(0);
    expect(buf.readUInt16LE(2)).toBe(1);
    // Number of images >= 3 (16, 32, 48)
    const count = buf.readUInt16LE(4);
    expect(count).toBeGreaterThanOrEqual(3);

    // Verify first entry width & height
    const w1 = buf.readUInt8(6);
    const h1 = buf.readUInt8(7);
    expect([16, 32, 48, 64]).toContain(w1 === 0 ? 256 : w1);
    expect([16, 32, 48, 64]).toContain(h1 === 0 ? 256 : h1);
  });

  it('ensures official src/app/icon.png exists and is a valid PNG', () => {
    const iconPath = path.join(rootApp, 'icon.png');
    expect(fs.existsSync(iconPath)).toBe(true);

    const buf = fs.readFileSync(iconPath);
    // PNG signature: 89 50 4E 47 0D 0A 1A 0A
    expect(buf.slice(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  });

  it('ensures official src/app/apple-icon.png exists and is a valid PNG', () => {
    const applePath = path.join(rootApp, 'apple-icon.png');
    expect(fs.existsSync(applePath)).toBe(true);

    const buf = fs.readFileSync(applePath);
    expect(buf.slice(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  });

  it('guarantees no conflicting public/favicon.ico exists', () => {
    const conflictPath = path.join(publicDir, 'favicon.ico');
    expect(fs.existsSync(conflictPath)).toBe(false);
  });

  it('guarantees no leftover next.svg or vercel.svg placeholders exist in public', () => {
    expect(fs.existsSync(path.join(publicDir, 'next.svg'))).toBe(false);
    expect(fs.existsSync(path.join(publicDir, 'vercel.svg'))).toBe(false);
  });

  it('guarantees layout generateMetadata emits valid brand icons fallback', async () => {
    const meta = await generateMetadata();
    expect(meta.icons).toBeDefined();
    const icons = meta.icons as NonNullable<typeof meta.icons>;
    expect(icons).toHaveProperty('icon');
    expect(icons).toHaveProperty('apple');
    expect(icons).toHaveProperty('shortcut');
  });

  it('verifies DEFAULT_BRAND_ICONS contains all necessary browser endpoints', () => {
    const iconsObj = DEFAULT_BRAND_ICONS as { shortcut?: string[]; icon?: ({ url: string } | string)[] };
    expect(iconsObj.shortcut).toContain('/favicon.ico');
    const iconList = Array.isArray(iconsObj.icon) ? iconsObj.icon : [];
    const urls = iconList.map(item => (typeof item === 'string' ? item : item.url));
    expect(urls).toContain('/favicon.ico');
    expect(urls).toContain('/icon.png');
  });
});
