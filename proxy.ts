import { getSessionCookie } from 'better-auth/cookies'
import { NextResponse, type NextRequest } from 'next/server'

// Optimistic check only: it reads the cookie, it does NOT validate the session.
// Always verify the session again on the server before reading protected data.
const protectedRoutes = ['/dashboard', '/checkout']

// Guests hold a real (anonymous) session cookie, so the cookie alone cannot tell
// a guest from a registered user. Redirecting signed-in users away from the auth
// pages is therefore done in the pages, which can read the session.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const hasSession = Boolean(getSessionCookie(request))

  if (!hasSession && protectedRoutes.some((route) => pathname.startsWith(route))) {
    const signIn = new URL('/auth/sign-in', request.url)
    signIn.searchParams.set('returnTo', `${pathname}${request.nextUrl.search}`)
    return NextResponse.redirect(signIn)
  }

  return NextResponse.next()
}

export const config = {
  // /api/* MUST stay out of this matcher: the Stripe webhook has no session cookie.
  matcher: ['/dashboard/:path*', '/checkout/:path*']
}
