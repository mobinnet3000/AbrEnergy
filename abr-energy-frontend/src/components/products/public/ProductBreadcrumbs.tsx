'use client';
import { ChevronLeft } from 'lucide-react';
import { Fragment } from 'react';

import { LocalizedLink } from '@/i18n/localized-link';
export interface Crumb {
  label: string;
  href?: string;
}

/** Accessible RTL breadcrumb trail shared by all catalog pages (theme-aware). */
export function ProductBreadcrumbs({ trail }: { trail: Crumb[] }) {
  return (
    <nav aria-label="breadcrumb">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm">
        {trail.map((crumb, i) => {
          const last = i === trail.length - 1;
          return (
            <Fragment key={`${crumb.label}-${i}`}>
              {i > 0 && (
                <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground/40" aria-hidden />
              )}
              <li className="flex items-center">
                {crumb.href && !last ? (
                  <LocalizedLink
                    href={crumb.href}
                    className="text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-emerald-500 rounded"
                  >
                    {crumb.label}
                  </LocalizedLink>
                ) : (
                  <span
                    aria-current={last ? 'page' : undefined}
                    className={last ? 'font-medium text-foreground' : 'text-muted-foreground'}
                  >
                    {crumb.label}
                  </span>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
