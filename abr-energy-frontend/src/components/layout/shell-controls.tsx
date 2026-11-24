'use client';
import { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { Sun, Moon, Globe } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useLocale, localeNames, activeLocales } from '@/i18n';
import type { Locale } from '@/i18n';
import { cn } from '@/lib/utils';

const emptySubscribe = () => () => {};

export function ThemeToggleButton({ className }: { className?: string }) {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const { theme, setTheme } = useTheme();
  const { t } = useLocale();

  return (
    <button
      type="button"
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      className={cn(
        'inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
        className,
      )}
      aria-label={t('common.toggle_theme')}
      aria-pressed={mounted && theme === 'dark'}
    >
      {mounted && theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

export function LocaleSwitcherMenu({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { locale, setLocale, t } = useLocale();

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-8 w-8 sm:h-9 sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-transparent sm:px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        aria-label={t('common.language')}
        aria-expanded={open}
      >
        <Globe className="h-4 w-4" />
        <span className="hidden sm:inline uppercase">{locale}</span>
      </button>
      {open && (
        <div
          className="absolute end-0 top-full z-60 mt-2 w-36 rounded-xl border border-border bg-popover p-1.5 shadow-lg"
        >
          {activeLocales.map((l) => (
            <button
              key={l}
              type="button"
              className={cn(
                'flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-sm transition-colors',
                locale === l
                  ? 'bg-primary/10 font-medium text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
              onClick={() => {
                setLocale(l as Locale);
                setOpen(false);
              }}
            >
              <span>{localeNames[l as Locale]}</span>
              {locale === l && <span aria-hidden>✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
