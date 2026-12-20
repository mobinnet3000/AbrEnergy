'use client';
import { motion } from 'framer-motion';
import { LocalizedLink } from '@/i18n/localized-link';
import { cn } from '@/lib/utils';

interface NavLinkProps {
  href: string;
  isActive: boolean;
  children: React.ReactNode;
  className?: string;
  scrolled?: boolean;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  external?: boolean;
  'data-home-nav-link'?: string;
}

export function NavLinkDesktop({
  href,
  isActive,
  children,
  className,
  scrolled,
  onClick,
  'data-home-nav-link': dataHomeNavLink,
}: NavLinkProps) {
  return (
    <LocalizedLink
      href={href}
      onClick={onClick}
      data-home-nav-link={dataHomeNavLink}
      className={cn(
        'relative whitespace-nowrap px-3.5 py-2 text-sm font-medium rounded-lg transition-colors duration-200',
        isActive
          ? scrolled
            ? 'text-[#086634] font-semibold dark:text-emerald-400'
            : 'text-white font-semibold'
          : scrolled
            ? 'text-muted-foreground hover:text-[#064B2B] dark:hover:text-emerald-300'
            : 'text-white/70 hover:text-white',
        className,
      )}
    >
      {children}
      {isActive && (
        <motion.span
          layoutId="activeNav"
          className={cn(
            'absolute inset-0 rounded-lg -z-10',
            scrolled ? 'bg-[#EAF4EE] ring-1 ring-[#086634]/15 dark:bg-emerald-950/40 dark:ring-emerald-400/20' : 'bg-white/10',
          )}
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        />
      )}
    </LocalizedLink>
  );
}

export function NavLinkMobile({
  href,
  isActive,
  children,
  onClick,
  className,
  'data-home-nav-link': dataHomeNavLink,
}: NavLinkProps) {
  return (
    <LocalizedLink
      href={href}
      onClick={onClick}
      data-home-nav-link={dataHomeNavLink}
      className={cn(
        'block px-4 py-3 rounded-xl text-sm font-medium transition-colors',
        isActive
          ? 'bg-[#EAF4EE] text-[#086634] font-semibold border-s-2 border-[#086634] dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-400'
          : 'text-muted-foreground hover:text-foreground hover:bg-muted/80',
        className,
      )}
    >
      {children}
    </LocalizedLink>
  );
}
