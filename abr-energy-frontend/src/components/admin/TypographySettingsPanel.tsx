'use client';

import { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Loader2, RotateCcw, Save, Type, Eye, Undo2, ShieldAlert } from 'lucide-react';
import type {
  TypographyFontId,
  TypographySectionConfig,
  TypographySectionKey,
  TypographySettings,
  TypographyWeight,
} from '@/types';
import {
  DEFAULT_TYPOGRAPHY_SETTINGS,
  FONT_OPTIONS,
  TYPOGRAPHY_SECTIONS,
  getFontCssStack,
  normalizeTypographySettings,
  validateTypographySettings,
} from '@/lib/typography';

interface TypographySettingsPanelProps {
  locale: 'fa' | 'en' | 'ar';
  savedSettings?: TypographySettings | null;
  canEdit: boolean;
  isSaving: boolean;
  onSave: (settings: TypographySettings) => Promise<void>;
}

const WEIGHT_OPTIONS: TypographyWeight[] = ['300', '400', '500', '600', '700', '800'];

export function TypographySettingsPanel({
  locale,
  savedSettings,
  canEdit,
  isSaving,
  onSave,
}: TypographySettingsPanelProps) {
  const normalizedSaved = useMemo(
    () => normalizeTypographySettings(savedSettings),
    [savedSettings]
  );

  const [draftOverride, setDraftOverride] = useState<TypographySettings | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const draft = draftOverride ?? normalizedSaved;
  const setDraft = (updater: (prev: TypographySettings) => TypographySettings) => {
    setDraftOverride((prev) => updater(prev ?? normalizedSaved));
  };

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(normalizedSaved),
    [draft, normalizedSaved]
  );

  const getFontLabel = (opt: (typeof FONT_OPTIONS)[number]) =>
    locale === 'en' ? opt.labelEn : locale === 'ar' ? opt.labelAr : opt.labelFa;

  const getSectionLabel = (sec: (typeof TYPOGRAPHY_SECTIONS)[number]) =>
    locale === 'en' ? sec.labelEn : locale === 'ar' ? sec.labelAr : sec.labelFa;

  const updateGlobal = <K extends keyof TypographySettings['global']>(
    key: K,
    value: TypographySettings['global'][K]
  ) => {
    setDraft((prev) => ({
      ...prev,
      global: { ...prev.global, [key]: value },
    }));
  };

  const updateSection = (
    key: TypographySectionKey,
    patch: Partial<TypographySectionConfig>
  ) => {
    setDraft((prev) => {
      const current = prev.sections[key] ?? { inherit: true };
      const next: TypographySectionConfig = { ...current, ...patch };
      return {
        ...prev,
        sections: {
          ...prev.sections,
          [key]: next,
        },
      };
    });
  };

  const handleSave = async () => {
    const check = validateTypographySettings(draft);
    if (!check.valid) {
      setValidationErrors(check.errors);
      return;
    }
    setValidationErrors([]);
    await onSave(draft);
    setDraftOverride(null);
  };

  const handleCancel = () => {
    setDraftOverride(null);
    setValidationErrors([]);
  };

  const handleResetDefault = () => {
    setDraftOverride(normalizeTypographySettings(DEFAULT_TYPOGRAPHY_SETTINGS));
    setValidationErrors([]);
  };

  const headingStack = getFontCssStack(draft.global.heading_font);
  const bodyStack = getFontCssStack(draft.global.body_font);
  const latinStack = getFontCssStack(draft.global.latin_font);
  const arabicStack = getFontCssStack(draft.global.arabic_font);

  return (
    <Card className="border-border/80">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Type className="h-5 w-5" />
            </div>
            <div>
              <CardTitle>
                {locale === 'en'
                  ? 'Typography & Appearance'
                  : locale === 'ar'
                    ? 'إعدادات الخطوط والمظهر'
                    : 'تایپوگرافی و فونت‌های وب‌سایت'}
              </CardTitle>
              <CardDescription>
                {locale === 'en'
                  ? 'Manage global fonts, weights, sizing, and section overrides with live preview.'
                  : locale === 'ar'
                    ? 'إدارة الخطوط العامة والأوزان والأحجام وتخصيص الأقسام مع معاينة مباشرة.'
                    : 'مدیریت فونت‌های سراسری، وزن، اندازه، فاصله خطوط و تنظیمات مستقل بخش‌ها با پیش‌نمایش زنده.'}
              </CardDescription>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canEdit || isSaving}
              onClick={handleResetDefault}
            >
              <RotateCcw className="me-1.5 h-3.5 w-3.5" />
              {locale === 'en' ? 'Reset Default' : locale === 'ar' ? 'إعادة الافتراضي' : 'بازگشت به پیش‌فرض'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canEdit || !isDirty || isSaving}
              onClick={handleCancel}
            >
              <Undo2 className="me-1.5 h-3.5 w-3.5" />
              {locale === 'en' ? 'Cancel' : locale === 'ar' ? 'إلغاء' : 'انصراف'}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!canEdit || isSaving}
              onClick={handleSave}
            >
              {isSaving ? (
                <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="me-1.5 h-3.5 w-3.5" />
              )}
              {locale === 'en' ? 'Save Typography' : locale === 'ar' ? 'حفظ الخطوط' : 'ذخیره تایپوگرافی'}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {!canEdit && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>
              {locale === 'en'
                ? 'Only Super Administrators can modify global typography settings.'
                : locale === 'ar'
                  ? 'فقط للمشرف العام صلاحية تعديل إعدادات الخطوط العامة.'
                  : 'تنها مدیر ارشد (Super Admin) مجاز به تغییر تنظیمات تایپوگرافی سراسری است.'}
            </span>
          </div>
        )}

        {validationErrors.length > 0 && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            <ul className="list-disc ps-5">
              {validationErrors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Global Typography Defaults */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              {locale === 'en' ? 'Global Heading Font' : locale === 'ar' ? 'خط العناوين العام' : 'فونت تیترهای سراسری'}
            </label>
            <select
              aria-label="Global heading font"
              disabled={!canEdit}
              value={draft.global.heading_font}
              onChange={(e) => updateGlobal('heading_font', e.target.value as TypographyFontId)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              {FONT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {getFontLabel(opt)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              {locale === 'en' ? 'Global Body Font' : locale === 'ar' ? 'خط النصوص العام' : 'فونت متن و رابط کاربری'}
            </label>
            <select
              aria-label="Global body font"
              disabled={!canEdit}
              value={draft.global.body_font}
              onChange={(e) => updateGlobal('body_font', e.target.value as TypographyFontId)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              {FONT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {getFontLabel(opt)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              {locale === 'en' ? 'English / Latin Font' : locale === 'ar' ? 'الخط الإنجليزي' : 'فونت انگلیسی / لاتین'}
            </label>
            <select
              aria-label="English Latin font"
              disabled={!canEdit}
              value={draft.global.latin_font}
              onChange={(e) => updateGlobal('latin_font', e.target.value as TypographyFontId)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              {FONT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {getFontLabel(opt)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              {locale === 'en' ? 'Arabic / Fallback Font' : locale === 'ar' ? 'الخط العربي / الاحتياطي' : 'فونت عربی / پشتیبان'}
            </label>
            <select
              aria-label="Arabic fallback font"
              disabled={!canEdit}
              value={draft.global.arabic_font}
              onChange={(e) => updateGlobal('arabic_font', e.target.value as TypographyFontId)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              {FONT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {getFontLabel(opt)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              {locale === 'en' ? 'Heading Weight' : locale === 'ar' ? 'وزن العناوين' : 'وزن تیترها'}
            </label>
            <select
              aria-label="Heading weight"
              disabled={!canEdit}
              value={draft.global.heading_weight}
              onChange={(e) => updateGlobal('heading_weight', e.target.value as TypographyWeight)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              {WEIGHT_OPTIONS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              {locale === 'en' ? 'Body Weight' : locale === 'ar' ? 'وزن النصوص' : 'وزن متن'}
            </label>
            <select
              aria-label="Body weight"
              disabled={!canEdit}
              value={draft.global.body_weight}
              onChange={(e) => updateGlobal('body_weight', e.target.value as TypographyWeight)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              {WEIGHT_OPTIONS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              {locale === 'en' ? 'Base Size (px)' : locale === 'ar' ? 'الحجم الأساسي (px)' : 'اندازه پایه (px)'}
            </label>
            <Input
              type="number"
              min={13}
              max={20}
              step={1}
              disabled={!canEdit}
              value={draft.global.base_size_px}
              onChange={(e) => updateGlobal('base_size_px', Number(e.target.value) || 16)}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              {locale === 'en' ? 'Line Height' : locale === 'ar' ? 'ارتفاع السطر' : 'فاصله خطوط (Line Height)'}
            </label>
            <Input
              type="number"
              min={1.2}
              max={2.2}
              step={0.05}
              disabled={!canEdit}
              value={draft.global.line_height}
              onChange={(e) => updateGlobal('line_height', Number(e.target.value) || 1.7)}
            />
          </div>
        </div>

        {/* Live Preview Before Saving */}
        <div className="rounded-xl border border-primary/20 bg-surface-subtle/60 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
            <Eye className="h-4 w-4" />
            <span>
              {locale === 'en'
                ? 'Live Typography Preview (Unsaved Draft)'
                : locale === 'ar'
                  ? 'معاينة مباشرة قبل الحفظ'
                  : 'پیش‌نمایش زنده پیش از ذخیره'}
            </span>
          </div>

          <div
            className="grid gap-4 md:grid-cols-3 rounded-lg bg-card p-4 border border-border"
            style={{
              fontSize: `${draft.global.base_size_px}px`,
              lineHeight: draft.global.line_height,
            }}
          >
            <div dir="rtl" className="space-y-1.5">
              <div
                style={{
                  fontFamily: headingStack,
                  fontWeight: Number(draft.global.heading_weight),
                }}
                className="text-lg"
              >
                ابر انرژی — محاسبه سیستم خورشیدی
              </div>
              <p
                style={{
                  fontFamily: bodyStack,
                  fontWeight: Number(draft.global.body_weight),
                }}
                className="text-sm text-muted-foreground"
              >
                سیستم 48 ولت (48V) با پنل راندمان بالا و ردیابی تابش زون Taban.
              </p>
            </div>

            <div dir="rtl" className="space-y-1.5">
              <div
                style={{
                  fontFamily: `${headingStack}, ${arabicStack}`,
                  fontWeight: Number(draft.global.heading_weight),
                }}
                className="text-lg"
              >
                أبر إنيرجي — حلول الطاقة الشمسية
              </div>
              <p
                style={{
                  fontFamily: arabicStack,
                  fontWeight: Number(draft.global.body_weight),
                }}
                className="text-sm text-muted-foreground"
              >
                تقدير الأثر البيئي وتصميم الألواح بقدرة 48V للمشاريع المستقلة.
              </p>
            </div>

            <div dir="ltr" className="space-y-1.5">
              <div
                style={{
                  fontFamily: latinStack,
                  fontWeight: Number(draft.global.heading_weight),
                }}
                className="text-lg"
              >
                AbarEnergy Solar Engineering
              </div>
              <p
                style={{
                  fontFamily: latinStack,
                  fontWeight: Number(draft.global.body_weight),
                }}
                className="text-sm text-muted-foreground"
              >
                Precision off-grid PV sizing with 48V DC bus &amp; PSH zone analysis.
              </p>
            </div>
          </div>
        </div>

        {/* Section-Specific Overrides */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold">
            {locale === 'en'
              ? 'Section-Specific Overrides (Optional)'
              : locale === 'ar'
                ? 'تخصيص الأقسام المستقلة (اختياري)'
                : 'تنظیمات مستقل بخش‌ها (اختیاری)'}
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            {TYPOGRAPHY_SECTIONS.map((sec) => {
              const cfg = draft.sections[sec.key] ?? { inherit: true };
              return (
                <div
                  key={sec.key}
                  className="rounded-lg border border-border bg-card p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{getSectionLabel(sec)}</span>
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>
                        {locale === 'en' ? 'Inherit global' : locale === 'ar' ? 'وراثة العام' : 'ارث‌بری از سراسری'}
                      </span>
                      <Switch
                        disabled={!canEdit}
                        checked={cfg.inherit !== false}
                        onCheckedChange={(checked) =>
                          updateSection(sec.key, { inherit: checked })
                        }
                      />
                    </label>
                  </div>

                  {cfg.inherit === false && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <select
                        aria-label={`${sec.key} font`}
                        disabled={!canEdit}
                        value={cfg.font_family ?? ''}
                        onChange={(e) =>
                          updateSection(sec.key, {
                            font_family: (e.target.value || undefined) as TypographyFontId | undefined,
                          })
                        }
                        className="rounded-md border border-input bg-background px-2 py-1.5 text-xs"
                      >
                        <option value="">
                          {locale === 'en' ? 'Default Font' : locale === 'ar' ? 'الخط الافتراضي' : 'فونت پیش‌فرض'}
                        </option>
                        {FONT_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.id}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label={`${sec.key} weight`}
                        disabled={!canEdit}
                        value={cfg.weight ?? ''}
                        onChange={(e) =>
                          updateSection(sec.key, {
                            weight: (e.target.value || undefined) as TypographyWeight | undefined,
                          })
                        }
                        className="rounded-md border border-input bg-background px-2 py-1.5 text-xs"
                      >
                        <option value="">
                          {locale === 'en' ? 'Default Weight' : locale === 'ar' ? 'الوزن الافتراضي' : 'وزن پیش‌فرض'}
                        </option>
                        {WEIGHT_OPTIONS.map((w) => (
                          <option key={w} value={w}>
                            {w}
                          </option>
                        ))}
                      </select>

                      <Input
                        type="number"
                        min={0.8}
                        max={1.5}
                        step={0.05}
                        placeholder="Scale (1.0)"
                        disabled={!canEdit}
                        value={cfg.size_scale ?? ''}
                        onChange={(e) =>
                          updateSection(sec.key, {
                            size_scale: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className="h-8 text-xs"
                      />

                      <Input
                        type="number"
                        min={1.1}
                        max={2.3}
                        step={0.05}
                        placeholder="Line height"
                        disabled={!canEdit}
                        value={cfg.line_height ?? ''}
                        onChange={(e) =>
                          updateSection(sec.key, {
                            line_height: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className="h-8 text-xs"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
