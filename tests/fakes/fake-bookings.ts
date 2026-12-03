import type { IBookingsRepository } from '@/src/booking/application/repositories/bookings.repository.interface'
import type { BookingDetails } from '@/src/booking/entities/models/booking'

export class FakeBookings implements IBookingsRepository {
  readonly attachCalls: { bookingId: string; paymentIntentId: string; idempotencyKey: string; amountCents: number }[] = []

  constructor(public bookings: BookingDetails[] = []) {}

  async findForUser(bookingId: string, userId: string): Promise<BookingDetails | null> {
    const booking = this.bookings.find((candidate) => candidate.id === bookingId && candidate.userId === userId)
    return booking ? { ...booking } : null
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
    status: 'PENDING',
    payment: null,
    dbNow,
    ...overrides
  }
}
