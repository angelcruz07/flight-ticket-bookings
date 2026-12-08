import { z } from 'zod'

const PLACEHOLDER_DOMAIN = '@anonymous.placeholder.invalid'

// Guests are created with an address that cannot receive mail. Reject that, and anything that is not an inbox.
export function parsePassengerEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const email = value.trim().toLowerCase()
  if (email.length === 0 || email.length > 254 || email.endsWith(PLACEHOLDER_DOMAIN)) return null
  const parsed = z.email().safeParse(email)
  return parsed.success ? parsed.data : null
}
