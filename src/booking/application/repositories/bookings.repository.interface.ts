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

  /** Marks the payment as paid, sells the seat and confirms the booking. */
  settleSucceeded(input: SettleInput): Promise<SettleResult>

  /** Marks the payment as failed, fails the booking and releases the seat. */
  settleFailed(input: SettleInput): Promise<SettleResult>
}

export type SettleInput = { eventId: string; eventType: string; paymentIntentId: string }

// settled: applied now. duplicate: this event id was already processed.
// unknown: no payment for that intent. seat-lost: paid but the seat was not ours anymore.
export type SettleResult = 'settled' | 'duplicate' | 'unknown' | 'seat-lost'
