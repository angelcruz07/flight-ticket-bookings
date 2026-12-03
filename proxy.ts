import { getSessionCookie } from 'better-auth/cookies'
import { NextResponse, type NextRequest } from 'next/server'

// Optimistic check only: it reads the cookie, it does NOT validate the session.
// Always verify the session again on the server before reading protected data.
const protectedRoutes = ['/dashboard', '/checkout']
const authRoutes = ['/auth/sign-in', '/auth/sign-up']

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const hasSession = Boolean(getSessionCookie(request))

  if (!hasSession && protectedRoutes.some((route) => pathname.startsWith(route))) {
    return NextResponse.redirect(new URL('/auth/sign-in', request.url))
  }

  if (hasSession && authRoutes.includes(pathname)) {
    return NextResponse.redirect(new URL('/', request.url))
  }

  return NextResponse.next()
}

export const config = {
  // /api/* MUST stay out of this matcher: the Stripe webhook has no session cookie.
  matcher: ['/dashboard/:path*', '/checkout/:path*', '/auth/:path*']
}
