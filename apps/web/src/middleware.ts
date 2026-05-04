import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';

import { routing } from './i18n/routing';

const intl = createMiddleware(routing);

const PROTECTED_PATTERNS = [
  /^\/[a-z]{2}\/(home|dashboard|directory|opportunities|events|mentoring|payments|profile|notifications|news|admin|network|messages|feed)(\/|$)/,
  /^\/(home|dashboard|directory|opportunities|events|mentoring|payments|profile|notifications|news|admin|network|messages|feed)(\/|$)/,
];
const ADMIN_PATTERNS = [/^\/[a-z]{2}\/admin/, /^\/admin/];

export default function middleware(req: NextRequest) {
  const intlResponse = intl(req);
  const path = req.nextUrl.pathname;

  const needsAuth = PROTECTED_PATTERNS.some((re) => re.test(path));
  if (!needsAuth) return intlResponse;

  const token = req.cookies.get('access_token')?.value;
  if (!token) {
    const url = req.nextUrl.clone();
    url.pathname = '/auth/sign-in';
    url.searchParams.set('next', path);
    return NextResponse.redirect(url);
  }

  // Admin role check is done server-side in the page; here we just keep the
  // route signed-in. Role enforcement happens via the JWT on the API.
  return intlResponse;
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};

export const _adminPatterns = ADMIN_PATTERNS;
