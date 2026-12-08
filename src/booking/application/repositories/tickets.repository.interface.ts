import type { BoardingPass } from '@/src/booking/entities/models/boarding-pass'

export interface ITicketsRepository {
  /**
   * Claims the unsent pass for a confirmed booking that has a real inbox.
   * Null when there is nothing to send (unknown, already claimed, or a guest without an email).
   */
  claimUnsent(paymentIntentId: string): Promise<BoardingPass | null>

  /** Same claim, addressed by the booking instead of the payment. */
  claimUnsentBooking(bookingId: string): Promise<BoardingPass | null>

  /** Drops the claim so a failed send can be tried again. */
  releaseClaim(bookingId: string): Promise<void>

  /** The confirmed pass only when it belongs to the user. */
  findOwnedConfirmed(bookingId: string, userId: string): Promise<BoardingPass | null>
}
