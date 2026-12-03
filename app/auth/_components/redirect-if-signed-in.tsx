import { redirect } from 'next/navigation'
import { authContainer } from '@/src/auth/di/container'

// Guests keep a session cookie, so only a registered user is bounced away from the auth pages.
// Reads the session: render it inside <Suspense> (cacheComponents).
export async function RedirectIfSignedIn() {
  const current = await authContainer.authenticationService.getSession()
  if (current && !current.user.isAnonymous) redirect('/')
  return null
}
