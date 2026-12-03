const FALLBACK = '/'

// Only same-site paths are allowed, so the redirect after sign-in cannot send people to another site
// ("//host" and "/\host" are treated as other hosts by browsers). Auth pages fall back to avoid loops.
export function safeReturnPath(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/')) return FALLBACK
  if (value.startsWith('//') || value.startsWith('/\\')) return FALLBACK
  if (value.startsWith('/auth')) return FALLBACK
  return value
}

export function authHref(page: '/auth/sign-in' | '/auth/sign-up', returnTo: unknown): string {
  const path = safeReturnPath(returnTo)
  return path === FALLBACK ? page : `${page}?returnTo=${encodeURIComponent(path)}`
}
