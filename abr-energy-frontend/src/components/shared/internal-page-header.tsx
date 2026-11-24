'use client';
import { cn } from '@/lib/utils';
import { BreadcrumbTrail, type Crumb } from './breadcrumb-trail';

export interface InternalPageHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  eyebrow?: React.ReactNode;
  breadcrumbs?: Crumb[];
  actions?: React.ReactNode;
  centered?: boolean;
  className?: string;
  contain?: boolean;
}

/**
 * Standardized header for internal public pages.
 * Supports breadcrumbs, eyebrow/badge, title (H1), description, and action controls.
 * Uses instant-visible engineering typography without opacity:0 initial states.
 */
export function InternalPageHeader({
  title,
  subtitle,
  eyebrow,
  breadcrumbs,
  actions,
  centered = false,
  className,
  contain = false,
}: InternalPageHeaderProps) {
  const headerContent = (
    <div
      className={cn(
        'relative pb-6 pt-4 sm:pb-8 sm:pt-6 md:pb-10 md:pt-8 border-b border-border/70',
        centered && 'text-center',
        !contain && className
      )}
    >
      <div className={cn('flex flex-col gap-3 sm:gap-4', centered && 'items-center')}>
        {breadcrumbs && breadcrumbs.length > 0 && (
          <div className={cn('w-full', centered && 'flex justify-center')}>
            <BreadcrumbTrail trail={breadcrumbs} />
          </div>
        )}

        {eyebrow && (
          <div>
            {typeof eyebrow === 'string' ? (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/20 bg-brand-soft px-2.5 py-1 text-xs font-semibold text-primary">
                {eyebrow}
              </span>
            ) : (
              eyebrow
            )}
          </div>
        )}

        <h1
          dir="auto"
          className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl"
        >
          {title}
        </h1>

        {subtitle && (
          <p
            dir="auto"
            className={cn(
              'text-sm text-muted-foreground sm:text-base leading-relaxed max-w-2xl',
              centered && 'mx-auto'
            )}
          >
            {subtitle}
          </p>
        )}

        {actions && (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {actions}
          </div>
        )}
      </div>
    </div>
  );

  if (contain) {
    return (
      <div className={cn('container-page relative z-10', className)}>
        {headerContent}
      </div>
    );
  }

  return headerContent;
}
