export type SeatState = 'available' | 'held' | 'mine' | 'pending' | 'sold'
export type SeatVisual = 'available' | 'mine' | 'held' | 'sold'
export type SeatPosition = 'window' | 'middle' | 'aisle'

export interface SeatLike {
  label: string
  column: string
  state: SeatState
}

export interface SeatViewModel {
  visual: SeatVisual
  interactive: boolean
  ariaLabel: string
}

export function seatPosition(column: string): SeatPosition {
  if (column === 'A' || column === 'F') return 'window'
  if (column === 'C' || column === 'D') return 'aisle'
  return 'middle'
}

// `pending` (another traveler is paying) looks exactly like `held`: either way the seat is not yours to take.
const VISUAL: Record<SeatState, SeatVisual> = {
  available: 'available',
  mine: 'mine',
  held: 'held',
  pending: 'held',
  sold: 'sold'
}

const STATUS_TEXT: Record<SeatVisual, string> = {
  available: 'available. Press to hold it.',
  mine: 'held by you. Press to release it.',
  held: 'held by another traveler.',
  sold: 'sold.'
}

export function toSeatViewModel(seat: SeatLike): SeatViewModel {
  const visual = VISUAL[seat.state]
  return {
    visual,
    interactive: visual === 'available' || visual === 'mine',
    ariaLabel: `Seat ${seat.label}, ${seatPosition(seat.column)}, ${STATUS_TEXT[visual]}`
  }
}

export const LEGEND: ReadonlyArray<{ visual: SeatVisual; label: string }> = [
  { visual: 'available', label: 'Available' },
  { visual: 'mine', label: 'Your seat' },
  { visual: 'held', label: 'Held by someone else' },
  { visual: 'sold', label: 'Sold' }
]
