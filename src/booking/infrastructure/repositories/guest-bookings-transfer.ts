import type { IGuestBookingsTransfer } from '@/src/booking/application/repositories/guest-bookings-transfer.interface'
import { Prisma, type PrismaClient } from '@/src/generated/prisma/client'

const DB_NOW = Prisma.sql`(now() AT TIME ZONE 'UTC')`

// Adapter: one transaction, with both users' advisory locks taken in a stable
// order so it serializes with seat holds and cannot deadlock a concurrent link.
export class PrismaGuestBookingsTransfer implements IGuestBookingsTransfer {
  constructor(private readonly prisma: PrismaClient) {}

  async transfer({ fromUserId, toUserId }: { fromUserId: string; toUserId: string }): Promise<void> {
    if (fromUserId === toUserId) return

    await this.prisma.$transaction(
      async (tx) => {
        for (const userId of [fromUserId, toUserId].sort()) {
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`
        }

        const targetHolds = await tx.$queryRaw<{ id: string }[]>`
          SELECT id FROM "seat"
          WHERE "holderId" = ${toUserId}
            AND (status = 'PAYMENT_PENDING' OR (status = 'HELD' AND "holdExpiresAt" > ${DB_NOW}))
          LIMIT 1`

        if (targetHolds.length > 0) {
          await tx.$executeRaw`
            UPDATE "booking" SET status = 'EXPIRED', "activeSeatId" = NULL, "updatedAt" = ${DB_NOW}
            WHERE "userId" = ${fromUserId} AND status = 'PENDING'
              AND "seatId" IN (SELECT id FROM "seat" WHERE "holderId" = ${fromUserId} AND status = 'HELD')`
          await tx.$executeRaw`
            UPDATE "seat" SET status = 'AVAILABLE', "holderId" = NULL, "holdExpiresAt" = NULL
            WHERE "holderId" = ${fromUserId} AND status = 'HELD'`
        }

        await tx.$executeRaw`UPDATE "seat" SET "holderId" = ${toUserId} WHERE "holderId" = ${fromUserId}`
        await tx.$executeRaw`UPDATE "booking" SET "userId" = ${toUserId} WHERE "userId" = ${fromUserId}`
      },
      { maxWait: 10_000, timeout: 10_000 }
    )
  }
}
