import { NextRequest, NextResponse } from 'next/server';

export function middleware(req: NextRequest) {
  const res = NextResponse.next();

  const hasSessionCookie =
    req.cookies.has('__Secure-authjs.session-token') ||
    req.cookies.has('authjs.session-token');
  const isRscRequest = Boolean(req.headers.get('rsc') || req.headers.get('next-router-prefetch'));

  // Edge cache ONLY anonymous full-document GET requests to avoid cache poisoning or RSC payload mixups
  if (req.method === 'GET' && !hasSessionCookie && !isRscRequest) {
    res.headers.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    res.headers.set('Vary', 'Cookie, RSC, Next-Router-State-Tree, Next-Router-Prefetch');
  } else {
    res.headers.set('Cache-Control', 'private, no-cache, no-store, must-revalidate');
  }

  return res;
}

export const config = {
  matcher: ['/ranking', '/perfil/:path*'],
};
