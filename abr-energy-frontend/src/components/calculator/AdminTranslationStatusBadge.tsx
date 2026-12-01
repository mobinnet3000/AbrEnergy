'use client';

import { Badge } from '@/components/ui/badge';
import { getCatalogTranslationStatus } from './catalog-i18n';

interface AdminTranslationBadgesProps {
  name?: string | null;
  nameEn?: string | null;
  nameAr?: string | null;
  modelName?: string | null;
  showFallbackPreview?: boolean;
}

const LOCALE_LABELS: Record<string, string> = {
  fa: 'FA',
  en: 'EN',
  ar: 'AR',
  model: 'Model',
};

export function AdminTranslationStatusBadges({
  name,
  nameEn,
  nameAr,
  modelName,
  showFallbackPreview = false,
}: AdminTranslationBadgesProps) {
  const status = getCatalogTranslationStatus({
    name,
    name_en: nameEn,
    name_ar: nameAr,
    model_name: modelName,
  });

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1">
        {(['fa', 'en', 'ar'] as const).map((loc) => {
          const isMissing = status.missingLocales.includes(loc);
          return (
            <Badge
              key={loc}
              variant={isMissing ? 'outline' : 'secondary'}
              className={
                isMissing
                  ? 'border-amber-300 bg-amber-50 text-amber-800 text-[10px] px-1.5 py-0'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] px-1.5 py-0'
              }
            >
              {LOCALE_LABELS[loc]}: {isMissing ? 'ناموجود' : 'دارد'}
            </Badge>
          );
        })}
      </div>

      {showFallbackPreview && status.missingLocales.length > 0 && (
        <div className="rounded-md border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-[11px] text-amber-900 space-y-0.5">
          <div className="font-medium">پیش‌نمایش جایگزین (Fallback) برای ترجمه‌های خالی:</div>
          {status.missingLocales.map((loc) => {
            const fb = status.fallbacks[loc];
            return (
              <div key={loc} dir="auto">
                <span className="font-semibold">{LOCALE_LABELS[loc]}:</span>{' '}
                <span>{fb.value}</span>{' '}
                <span className="text-amber-700">({LOCALE_LABELS[fb.sourceLocale]})</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
