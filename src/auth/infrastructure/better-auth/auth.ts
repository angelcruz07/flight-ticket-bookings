import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { nextCookies } from 'better-auth/next-js'
import { prisma } from '@/src/shared/infrastructure/database/prisma'

// Better Auth is an infrastructure detail. Only the adapters in this folder
// and the route handler in app/api/auth may import it.
export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8
  },
  // Must be the last plugin: lets server actions set the session cookie.
  plugins: [nextCookies()]
})

export type BetterAuth = typeof auth
