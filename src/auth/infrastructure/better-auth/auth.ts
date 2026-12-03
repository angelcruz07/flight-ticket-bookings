import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { nextCookies } from 'better-auth/next-js'
import { anonymous } from 'better-auth/plugins'
import { PrismaGuestBookingsTransfer } from '@/src/booking/infrastructure/repositories/guest-bookings-transfer'
import { prisma } from '@/src/shared/infrastructure/database/prisma'

const guestBookingsTransfer = new PrismaGuestBookingsTransfer(prisma)

// Better Auth is an infrastructure detail. Only the adapters in this folder
// and the route handler in app/api/auth may import it.
export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8
  },
  plugins: [
    // Guests are real users (isAnonymous) so seat holds stay keyed by user id.
    anonymous({
      // Booking.userId cascades on delete: before Better Auth deletes the guest
      // after sign-in/sign-up, hand its holds and bookings to the real account.
      onLinkAccount: async ({ anonymousUser, newUser }) => {
        await guestBookingsTransfer.transfer({ fromUserId: anonymousUser.user.id, toUserId: newUser.user.id })
      }
    }),
    // Must be the last plugin: lets server actions set the session cookie.
    nextCookies()
  ]
})

export type BetterAuth = typeof auth
