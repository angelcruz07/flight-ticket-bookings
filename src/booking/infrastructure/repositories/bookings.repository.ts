import type { IBookingsRepository } from '@/src/booking/application/repositories/bookings.repository.interface'
import type { BookingDetails } from '@/src/booking/entities/models/booking'
import { Prisma, type PrismaClient } from '@/src/generated/prisma/client'

const DB_NOW = Prisma.sql`(now() AT TIME ZONE 'UTC')`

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
      status: booking.status,
      payment: booking.payment
        ? { paymentIntentId: booking.payment.paymentIntentId, status: booking.payment.status }
        : null,
      dbNow
    }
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
}
