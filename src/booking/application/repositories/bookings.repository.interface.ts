import type { BookingDetails } from '@/src/booking/entities/models/booking'

export interface IBookingsRepository {
  /** The booking only when it belongs to the user; null otherwise. */
  findForUser(bookingId: string, userId: string): Promise<BookingDetails | null>

  /**
   * Stores the payment of a booking. Idempotent: when the booking already has a
   * payment the existing one is kept.
   */
  attachPayment(input: {
    bookingId: string
    paymentIntentId: string
    idempotencyKey: string
    amountCents: number
  }): Promise<void>
}
