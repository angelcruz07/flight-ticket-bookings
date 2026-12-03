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

  /** Raw seat rows plus the database clock used to resolve expired holds. */
  getSeatMap(flightId: string): Promise<{ seats: SeatRecord[]; dbNow: Date }>
}
