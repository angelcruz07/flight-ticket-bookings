import type {
  IBookingsRepository,
  SettleInput,
  SettleResult
} from '@/src/booking/application/repositories/bookings.repository.interface'
import type { BookingDetails } from '@/src/booking/entities/models/booking'
import { Prisma, type PrismaClient } from '@/src/generated/prisma/client'

const DB_NOW = Prisma.sql`(now() AT TIME ZONE 'UTC')`

const TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 10_000 }

interface PaymentOwner {
  paymentId: string
  bookingId: string
  seatId: string
  userId: string
}

export class PrismaBookingsRepository implements IBookingsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findForUser(bookingId: string, userId: string): Promise<BookingDetails | null> {
    const [booking, [{ dbNow }]] = await Promise.all([
      this.prisma.booking.findFirst({ where: { id: bookingId, userId }, include: { payment: true } }),
      this.prisma.$queryRaw<{ dbNow: Date }[]>`SELECT ${DB_NOW} AS "dbNow"`
    ])
    if (!booking) return null

    const [seat, flight] = await Promise.all([
      this.prisma.seat.findUniqueOrThrow({ where: { id: booking.seatId } }),
      this.prisma.flight.findUniqueOrThrow({ where: { id: booking.flightId } })
    ])

    return {
      id: booking.id,
      userId: booking.userId,
      seatId: booking.seatId,
      seatLabel: seat.label,
      seatStatus: seat.status,
      // Only the holder's own booking is read here, so the expiry is not leaked.
      holdExpiresAt: seat.holderId === userId ? seat.holdExpiresAt : null,
      flightCode: flight.code,
      origin: flight.origin,
      destination: flight.destination,
      amountCents: booking.amountCents,
      currency: booking.currency,
      passengerEmail: booking.passengerEmail,
      status: booking.status,
      ticketSentAt: booking.ticketSentAt,
      payment: booking.payment
        ? { paymentIntentId: booking.payment.paymentIntentId, status: booking.payment.status }
        : null,
      dbNow
    }
  }

  async setPassengerEmail(input: { bookingId: string; userId: string; email: string }): Promise<boolean> {
    const updated = await this.prisma.booking.updateMany({
      where: {
        id: input.bookingId,
        userId: input.userId,
        OR: [{ status: 'PENDING' }, { status: 'CONFIRMED', ticketSentAt: null }]
      },
      data: { passengerEmail: input.email }
    })
    return updated.count > 0
  }

  // Native upsert (ON CONFLICT): concurrent checkouts of one booking keep a single payment.
  async attachPayment(input: {
    bookingId: string
    paymentIntentId: string
    idempotencyKey: string
    amountCents: number
  }): Promise<void> {
    await this.prisma.payment.upsert({
      where: { bookingId: input.bookingId },
      create: input,
      update: {}
    })
  }

  async settleSucceeded(input: SettleInput): Promise<SettleResult> {
    return this.settle(input, async (tx, owner) => {
      await tx.$executeRaw`
        UPDATE "payment" SET status = 'SUCCEEDED', "updatedAt" = ${DB_NOW}
        WHERE id = ${owner.paymentId} AND status = 'REQUIRES_PAYMENT'`

      // The seat must still be the buyer's: PAYMENT_PENDING, or HELD after a revert.
      const sold = await tx.$executeRaw`
        UPDATE "seat" SET status = 'SOLD', "holdExpiresAt" = NULL
        WHERE id = ${owner.seatId} AND "holderId" = ${owner.userId} AND status IN ('PAYMENT_PENDING', 'HELD')`

      if (sold > 0) {
        await tx.$executeRaw`
          UPDATE "booking" SET status = 'CONFIRMED', "updatedAt" = ${DB_NOW}
          WHERE id = ${owner.bookingId} AND status = 'PENDING'`
        return 'settled'
      }

      await tx.$executeRaw`
        UPDATE "booking" SET status = 'FAILED', "activeSeatId" = NULL, "updatedAt" = ${DB_NOW}
        WHERE id = ${owner.bookingId} AND status = 'PENDING'`
      return 'seat-lost'
    })
  }

  async settleFailed(input: SettleInput): Promise<SettleResult> {
    return this.settle(input, async (tx, owner) => {
      await tx.$executeRaw`
        UPDATE "payment" SET status = 'FAILED', "updatedAt" = ${DB_NOW}
        WHERE id = ${owner.paymentId} AND status = 'REQUIRES_PAYMENT'`

      await tx.$executeRaw`
        UPDATE "booking" SET status = 'FAILED', "activeSeatId" = NULL, "updatedAt" = ${DB_NOW}
        WHERE id = ${owner.bookingId} AND status = 'PENDING'`

      // HELD is included: a client may have reverted right before this event
      // arrived, and a failed booking must not keep the seat.
      await tx.$executeRaw`
        UPDATE "seat" SET status = 'AVAILABLE', "holderId" = NULL, "holdExpiresAt" = NULL
        WHERE id = ${owner.seatId} AND "holderId" = ${owner.userId} AND status IN ('PAYMENT_PENDING', 'HELD')`
      return 'settled'
    })
  }

  // Records the event id and applies the change in one transaction. The primary
  // key insert serializes duplicate deliveries: a second one waits for the first
  // commit, then conflicts and does nothing.
  private async settle(
    input: SettleInput,
    apply: (tx: Prisma.TransactionClient, owner: PaymentOwner) => Promise<SettleResult>
  ): Promise<SettleResult> {
    return this.prisma.$transaction(async (tx) => {
      const owners = await tx.$queryRaw<PaymentOwner[]>`
        SELECT p.id AS "paymentId", b.id AS "bookingId", b."seatId" AS "seatId", b."userId" AS "userId"
        FROM "payment" p JOIN "booking" b ON b.id = p."bookingId"
        WHERE p."paymentIntentId" = ${input.paymentIntentId}`
      if (owners.length === 0) return 'unknown'

      const recorded = await tx.$executeRaw`
        INSERT INTO "webhook_event" (id, type) VALUES (${input.eventId}, ${input.eventType})
        ON CONFLICT (id) DO NOTHING`
      if (recorded === 0) return 'duplicate'

      return apply(tx, owners[0])
    }, TRANSACTION_OPTIONS)
  }
}
