import type { ISeatInventoryRepository } from '@/src/booking/application/repositories/seat-inventory.repository.interface'
import { ActiveHoldExistsError, SeatUnavailableError } from '@/src/booking/entities/errors/booking.errors'
import type { Hold } from '@/src/booking/entities/models/hold'
import type { SeatRecord } from '@/src/booking/entities/models/seat'
import { Prisma, type PrismaClient } from '@/src/generated/prisma/client'

// Seat timestamps are `timestamp(3)` without time zone and Prisma stores UTC,
// so the database clock is compared in UTC too, regardless of session time zone.
const DB_NOW = Prisma.sql`(now() AT TIME ZONE 'UTC')`

const TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 10_000 }

// Adapter: every transition is one conditional UPDATE decided by the database
// clock. The row lock makes concurrent writers queue; the loser re-evaluates the
// guard against the committed row, matches 0 rows and gets SeatUnavailableError.
export class PrismaSeatInventoryRepository implements ISeatInventoryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async hold({ seatId, userId, holdSeconds }: { seatId: string; userId: string; holdSeconds: number }): Promise<Hold> {
    return this.prisma.$transaction(async (tx) => {
      // Serializes the "one active hold per user" check for the same user only.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`

      const existing = await tx.$queryRaw<{ bookingId: string; holdExpiresAt: Date }[]>`
        SELECT b.id AS "bookingId", s."holdExpiresAt"
        FROM "seat" s
        JOIN "booking" b ON b."activeSeatId" = s.id AND b.status = 'PENDING'
        WHERE s.id = ${seatId} AND s.status = 'HELD' AND s."holderId" = ${userId}
          AND s."holdExpiresAt" > ${DB_NOW}`
      if (existing.length > 0) {
        return { seatId, bookingId: existing[0].bookingId, holdExpiresAt: existing[0].holdExpiresAt }
      }

      const otherActive = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "seat"
        WHERE "holderId" = ${userId} AND id <> ${seatId}
          AND (status = 'PAYMENT_PENDING' OR (status = 'HELD' AND "holdExpiresAt" > ${DB_NOW}))
        LIMIT 1`
      if (otherActive.length > 0) throw new ActiveHoldExistsError()

      const claimed = await tx.$queryRaw<{ flightId: string; holdExpiresAt: Date }[]>`
        UPDATE "seat"
        SET status = 'HELD', "holderId" = ${userId},
            "holdExpiresAt" = ${DB_NOW} + make_interval(secs => ${holdSeconds})
        WHERE id = ${seatId}
          AND (status = 'AVAILABLE' OR (status = 'HELD' AND "holdExpiresAt" <= ${DB_NOW}))
        RETURNING "flightId", "holdExpiresAt"`
      if (claimed.length === 0) throw new SeatUnavailableError()

      // Takeover of an expired hold: its booking must stop owning the seat.
      await tx.$executeRaw`
        UPDATE "booking" SET status = 'EXPIRED', "activeSeatId" = NULL, "updatedAt" = ${DB_NOW}
        WHERE "activeSeatId" = ${seatId} AND status = 'PENDING'`

      const flight = await tx.flight.findUniqueOrThrow({
        where: { id: claimed[0].flightId },
        select: { priceCents: true, currency: true }
      })
      const booking = await tx.booking.create({
        data: {
          userId,
          seatId,
          flightId: claimed[0].flightId,
          activeSeatId: seatId,
          amountCents: flight.priceCents,
          currency: flight.currency
        },
        select: { id: true }
      })

      return { seatId, bookingId: booking.id, holdExpiresAt: claimed[0].holdExpiresAt }
    }, TRANSACTION_OPTIONS)
  }

  async release({ seatId, userId }: { seatId: string; userId: string }): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const released = await tx.$executeRaw`
        UPDATE "seat" SET status = 'AVAILABLE', "holderId" = NULL, "holdExpiresAt" = NULL
        WHERE id = ${seatId} AND "holderId" = ${userId} AND status = 'HELD'`
      if (released === 0) return false

      await tx.$executeRaw`
        UPDATE "booking" SET status = 'EXPIRED', "activeSeatId" = NULL, "updatedAt" = ${DB_NOW}
        WHERE "activeSeatId" = ${seatId} AND status = 'PENDING'`
      return true
    }, TRANSACTION_OPTIONS)
  }

  async markPaymentPending({ bookingId, userId }: { bookingId: string; userId: string }): Promise<boolean> {
    const started = await this.prisma.$executeRaw`
      UPDATE "seat" s SET status = 'PAYMENT_PENDING'
      FROM "booking" b
      WHERE b.id = ${bookingId} AND b."userId" = ${userId} AND b.status = 'PENDING'
        AND s.id = b."seatId" AND s.status = 'HELD' AND s."holderId" = ${userId}
        AND s."holdExpiresAt" > ${DB_NOW}`
    if (started > 0) return true

    // Double submit: already PAYMENT_PENDING for the same user and booking.
    const alreadyPending = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT s.id FROM "seat" s JOIN "booking" b ON b."seatId" = s.id
      WHERE b.id = ${bookingId} AND b."userId" = ${userId} AND b.status = 'PENDING'
        AND s.status = 'PAYMENT_PENDING' AND s."holderId" = ${userId}`
    return alreadyPending.length > 0
  }

  async revertPayment({ bookingId, userId }: { bookingId: string; userId: string }): Promise<'reverted' | 'expired' | 'ignored'> {
    // Both statements share the guard: the payment is still unpaid and the user
    // still owns the PAYMENT_PENDING seat. A webhook that won the race changed
    // seat/payment state, so the guard matches nothing.
    return this.prisma.$transaction(async (tx) => {
      const reverted = await tx.$executeRaw`
        UPDATE "seat" s SET status = 'HELD'
        FROM "booking" b, "payment" p
        WHERE b.id = ${bookingId} AND b."userId" = ${userId} AND b.status = 'PENDING'
          AND p."bookingId" = b.id AND p.status = 'REQUIRES_PAYMENT'
          AND s.id = b."seatId" AND s.status = 'PAYMENT_PENDING' AND s."holderId" = ${userId}
          AND s."holdExpiresAt" > ${DB_NOW}`
      if (reverted > 0) return 'reverted' as const

      // The original hold ran out while paying: free the seat instead of leaving it stuck.
      const expired = await tx.$executeRaw`
        UPDATE "seat" s SET status = 'AVAILABLE', "holderId" = NULL, "holdExpiresAt" = NULL
        FROM "booking" b, "payment" p
        WHERE b.id = ${bookingId} AND b."userId" = ${userId} AND b.status = 'PENDING'
          AND p."bookingId" = b.id AND p.status = 'REQUIRES_PAYMENT'
          AND s.id = b."seatId" AND s.status = 'PAYMENT_PENDING' AND s."holderId" = ${userId}
          AND s."holdExpiresAt" <= ${DB_NOW}`
      if (expired === 0) return 'ignored' as const

      await tx.$executeRaw`
        UPDATE "booking" SET status = 'EXPIRED', "activeSeatId" = NULL, "updatedAt" = ${DB_NOW}
        WHERE id = ${bookingId} AND status = 'PENDING'`
      return 'expired' as const
    }, TRANSACTION_OPTIONS)
  }

  // Raw rows plus the database clock; callers resolve expiry against `dbNow`.
  async getSeatMap(flightId: string): Promise<{ seats: SeatRecord[]; dbNow: Date }> {
    const [seats, activeBookings, [{ dbNow }]] = await Promise.all([
      this.prisma.seat.findMany({
        where: { flightId },
        select: {
          id: true,
          flightId: true,
          label: true,
          row: true,
          column: true,
          status: true,
          holderId: true,
          holdExpiresAt: true
        },
        orderBy: [{ row: 'asc' }, { column: 'asc' }]
      }),
      this.prisma.booking.findMany({
        where: { flightId, status: 'PENDING', activeSeatId: { not: null } },
        select: { id: true, activeSeatId: true }
      }),
      this.prisma.$queryRaw<{ dbNow: Date }[]>`SELECT ${DB_NOW} AS "dbNow"`
    ])
    const bookingBySeat = new Map(activeBookings.map((booking) => [booking.activeSeatId, booking.id]))
    return { seats: seats.map((seat) => ({ ...seat, activeBookingId: bookingBySeat.get(seat.id) ?? null })), dbNow }
  }
}
