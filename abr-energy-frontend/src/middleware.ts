import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { locales, defaultLocale } from '@/i18n/config';

const PRIVATE_ROUTE_SEGMENTS = new Set([
  'admin',
  'dashboard',
  'login',
  'register',
  'forgot-password',
  'preview',
  'profile',
  'account',
]);

export function isPrivateCachePath(pathname: string): boolean {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return false;
  const targetSegment = locales.includes(segments[0] as typeof locales[number])
    ? segments[1]
    : segments[0];
  return Boolean(targetSegment && PRIVATE_ROUTE_SEGMENTS.has(targetSegment.toLowerCase()));
}

function applyPrivateCacheHeaders(response: NextResponse, pathname: string): NextResponse {
  if (isPrivateCachePath(pathname)) {
    response.headers.set('Cache-Control', 'private, no-store');
  }
  return response;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check if pathname has a known locale
  const pathnameHasLocale = locales.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );

  if (pathnameHasLocale) {
    // Extract the locale and set as cookie
    const firstSegment = pathname.split('/')[1];
    const response = NextResponse.next();
    if (locales.includes(firstSegment as typeof locales[number])) {
      response.cookies.set('locale', firstSegment, { path: '/' });
    }
    return applyPrivateCacheHeaders(response, pathname);
  }

  // Get preferred locale from cookie or use default
  const cookieLocale = request.cookies.get('locale')?.value;
  const preferredLocale = locales.includes(cookieLocale as typeof locales[number])
    ? cookieLocale
    : defaultLocale;

  // Redirect to locale-prefixed path using public site origin when configured
  // so reverse-proxied requests (127.0.0.1:3000) never leak internal hostnames.
  const newPathname = `/${preferredLocale}${pathname === '/' ? '' : pathname}`;
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || request.url;
  const redirectUrl = new URL(`${newPathname}${request.nextUrl.search}`, baseUrl);
  return applyPrivateCacheHeaders(NextResponse.redirect(redirectUrl), newPathname);
}

export const config = {
  matcher: [
    '/((?!_next|api|media|static|fonts|favicon.ico|images|locales|.*\\..*).*)',
  ],
};
