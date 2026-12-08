import type { ITicketsRepository } from '@/src/booking/application/repositories/tickets.repository.interface'
import type { BoardingPass } from '@/src/booking/entities/models/boarding-pass'
import { Prisma, type PrismaClient } from '@/src/generated/prisma/client'

export class PrismaTicketsRepository implements ITicketsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async claimUnsent(paymentIntentId: string): Promise<BoardingPass | null> {
    return this.claim(Prisma.sql`p."paymentIntentId" = ${paymentIntentId}`)
  }

  async claimUnsentBooking(bookingId: string): Promise<BoardingPass | null> {
    return this.claim(Prisma.sql`b.id = ${bookingId}`)
  }

  private async claim(match: Prisma.Sql): Promise<BoardingPass | null> {
    const claimed = await this.prisma.$queryRaw<{ id: string }[]>`
      UPDATE "booking" AS b
      SET "ticketSentAt" = (now() AT TIME ZONE 'UTC')
      FROM "payment" AS p, "user" AS u
      WHERE p."bookingId" = b.id
        AND u.id = b."userId"
        AND ${match}
        AND b.status::text = 'CONFIRMED'
        AND b."ticketSentAt" IS NULL
        AND (
          b."passengerEmail" IS NOT NULL
          OR COALESCE(u."isAnonymous", false) = false
        )
      RETURNING b.id`

    const bookingId = claimed[0]?.id
    if (!bookingId) return null
    return this.loadPass(bookingId)
  }

  async releaseClaim(bookingId: string): Promise<void> {
    await this.prisma.booking.update({ where: { id: bookingId }, data: { ticketSentAt: null } })
  }

  async findOwnedConfirmed(bookingId: string, userId: string): Promise<BoardingPass | null> {
    const booking = await this.prisma.booking.findFirst({
      where: { id: bookingId, userId, status: 'CONFIRMED' },
      select: { id: true }
    })
    if (!booking) return null
    return this.loadPass(booking.id)
  }

  private async loadPass(bookingId: string): Promise<BoardingPass | null> {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { user: true }
    })
    if (!booking) return null

    const [seat, flight] = await Promise.all([
      this.prisma.seat.findUnique({ where: { id: booking.seatId } }),
      this.prisma.flight.findUnique({ where: { id: booking.flightId } })
    ])
    if (!seat || !flight) return null

    return {
      bookingId: booking.id,
      passengerName: booking.user.name,
      email: booking.passengerEmail?.trim() || booking.user.email,
      flightCode: flight.code,
      origin: flight.origin,
      destination: flight.destination,
      departsAt: flight.departsAt,
      arrivesAt: flight.arrivesAt,
      seatLabel: seat.label,
      amountCents: booking.amountCents,
      currency: booking.currency
    }
  }
}
