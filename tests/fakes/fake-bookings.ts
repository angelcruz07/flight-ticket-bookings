import type { IBookingsRepository, SettleInput, SettleResult } from '@/src/booking/application/repositories/bookings.repository.interface'
import type { BookingDetails } from '@/src/booking/entities/models/booking'

export class FakeBookings implements IBookingsRepository {
  readonly processedEvents = new Set<string>()
  readonly attachCalls: { bookingId: string; paymentIntentId: string; idempotencyKey: string; amountCents: number }[] = []

  constructor(public bookings: BookingDetails[] = []) {}

  async findForUser(bookingId: string, userId: string): Promise<BookingDetails | null> {
    const booking = this.bookings.find((candidate) => candidate.id === bookingId && candidate.userId === userId)
    return booking ? { ...booking } : null
  }

  async setPassengerEmail(input: { bookingId: string; userId: string; email: string }): Promise<boolean> {
    const booking = this.bookings.find(
      (candidate) =>
        candidate.id === input.bookingId &&
        candidate.userId === input.userId &&
        (candidate.status === 'PENDING' || (candidate.status === 'CONFIRMED' && candidate.ticketSentAt === null))
    )
    if (!booking) return false
    booking.passengerEmail = input.email
    return true
  }

  async attachPayment(input: {
    bookingId: string
    paymentIntentId: string
    idempotencyKey: string
    amountCents: number
  }): Promise<void> {
    this.attachCalls.push(input)
    const booking = this.bookings.find((candidate) => candidate.id === input.bookingId)
    if (booking && !booking.payment) {
      booking.payment = { paymentIntentId: input.paymentIntentId, status: 'REQUIRES_PAYMENT' }
    }
  }

  async settleSucceeded(input: SettleInput): Promise<SettleResult> {
    return this.settle(input, (booking) => {
      if (booking.seatStatus === 'PAYMENT_PENDING' || booking.seatStatus === 'HELD') {
        booking.seatStatus = 'SOLD'
        booking.holdExpiresAt = null
        booking.status = 'CONFIRMED'
        booking.payment!.status = 'SUCCEEDED'
        return 'settled'
      }
      booking.status = 'FAILED'
      booking.payment!.status = 'SUCCEEDED'
      return 'seat-lost'
    })
  }

  async settleFailed(input: SettleInput): Promise<SettleResult> {
    return this.settle(input, (booking) => {
      if (booking.seatStatus === 'PAYMENT_PENDING' || booking.seatStatus === 'HELD') {
        booking.seatStatus = 'AVAILABLE'
        booking.holdExpiresAt = null
      }
      booking.status = 'FAILED'
      booking.payment!.status = 'FAILED'
      return 'settled'
    })
  }

  private settle(input: SettleInput, apply: (booking: BookingDetails) => SettleResult): SettleResult {
    const booking = this.bookings.find((candidate) => candidate.payment?.paymentIntentId === input.paymentIntentId)
    if (!booking) return 'unknown'
    if (this.processedEvents.has(input.eventId)) return 'duplicate'
    this.processedEvents.add(input.eventId)
    return apply(booking)
  }
}

export function makeBooking(overrides: Partial<BookingDetails> = {}): BookingDetails {
  const dbNow = overrides.dbNow ?? new Date('2027-01-01T10:00:00Z')
  return {
    id: 'booking-1',
    userId: 'user-a',
    seatId: 'seat-1',
    seatLabel: '1A',
    seatStatus: 'HELD',
    holdExpiresAt: new Date(dbNow.getTime() + 300_000),
    flightCode: 'FB100',
    origin: 'MEX',
    destination: 'CUN',
    amountCents: 12345,
    currency: 'usd',
    passengerEmail: null,
    status: 'PENDING',
    ticketSentAt: null,
    payment: null,
    dbNow,
    ...overrides
  }
}
