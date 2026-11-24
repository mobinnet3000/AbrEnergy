'use client';
import { Languages } from 'lucide-react';
import { useLocale } from '@/i18n';

interface FallbackLanguageBannerProps {
  isFallback?: boolean;
  className?: string;
}

export function FallbackLanguageBanner({ isFallback, className = '' }: FallbackLanguageBannerProps) {
  const { locale } = useLocale();

  // If currently in Persian (the source language), or not a fallback, render nothing
  if (!isFallback || locale === 'fa') {
    return null;
  }

  const message =
    locale === 'ar'
      ? 'ملاحظة: الترجمة العربية الرسمية لهذا المحتوى قيد الإعداد حالياً. يتم عرض النسخة الفارسية الأصلية.'
      : 'Note: Official English translation for this content is currently being prepared. Displaying original Persian version.';

  const sourceLang = locale === 'ar' ? 'المحتوى الأصلي (فارسي)' : 'Original Source (FA)';

  return (
    <aside
      role="status"
      aria-live="polite"
      className={`my-4 flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-foreground backdrop-blur-xs shadow-xs ${className}`}
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Languages className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
        <p className="text-xs sm:text-sm font-medium text-foreground/90">{message}</p>
        <span className="inline-flex self-start sm:self-auto items-center rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
          {sourceLang}
        </span>
      </div>
    </aside>
  );
}
