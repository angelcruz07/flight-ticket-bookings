import type { Hold } from '@/src/booking/entities/models/hold'
import type { SeatRecord } from '@/src/booking/entities/models/seat'

// Port: the database is the single arbiter of seat ownership. Every transition
// is atomic and evaluated against the database clock, never the app clock.
export interface ISeatInventoryRepository {
  /**
   * Holds a seat for a user. Idempotent for the seat the user already actively
   * holds (expiry is not extended).
   * @throws SeatUnavailableError when the seat cannot be held.
   * @throws ActiveHoldExistsError when the user actively holds a different seat.
   */
  hold(input: { seatId: string; userId: string; holdSeconds: number }): Promise<Hold>

  /** Releases the user's own HELD seat. Returns false when nothing was released. */
  release(input: { seatId: string; userId: string }): Promise<boolean>

  /**
   * Moves the user's unexpired HELD seat of a booking to PAYMENT_PENDING so the
   * hold timer stops applying. Idempotent when it is already PAYMENT_PENDING.
   * Returns false when the hold expired or does not belong to the user.
   */
  markPaymentPending(input: { bookingId: string; userId: string }): Promise<boolean>

  /**
   * Moves the user's PAYMENT_PENDING seat back to HELD keeping the ORIGINAL
   * expiry (a revert never extends a hold).
   * - 'reverted': the seat is HELD again.
   * - 'expired': the original hold had already run out; the seat was released.
   * - 'ignored': nothing to revert (not the holder, already SOLD or released).
   */
  revertPayment(input: { bookingId: string; userId: string }): Promise<'reverted' | 'expired' | 'ignored'>

  /** Raw seat rows plus the database clock used to resolve expired holds. */
  getSeatMap(flightId: string): Promise<{ seats: SeatRecord[]; dbNow: Date }>
}
