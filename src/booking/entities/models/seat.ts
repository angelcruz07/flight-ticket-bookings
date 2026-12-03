export type SeatStatus = 'AVAILABLE' | 'HELD' | 'PAYMENT_PENDING' | 'SOLD'

// Raw seat state as stored. `holdExpiresAt` is only meaningful together with `dbNow`.
export interface SeatRecord {
  id: string
  flightId: string
  label: string
  row: number
  column: string
  status: SeatStatus
  holderId: string | null
  holdExpiresAt: Date | null
  // The PENDING booking that owns the seat right now, if any.
  activeBookingId: string | null
}

export type SeatViewState = 'available' | 'held' | 'mine' | 'pending' | 'sold'

// What clients see: expiry already resolved against the database clock.
export interface SeatView {
  id: string
  label: string
  row: number
  column: string
  state: SeatViewState
  // Only set for the current user's own HELD seat, so the UI can run a countdown.
  holdExpiresAt: Date | null
  // Only set on the current user's own active seat, so they can open checkout.
  bookingId: string | null
}

export interface SeatMap {
  seats: SeatView[]
  // Database clock at read time; clients use it to avoid clock skew.
  serverNow: Date
}
