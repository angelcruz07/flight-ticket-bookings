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

const POSITION_TEXT: Record<SeatPosition, string> = {
  window: 'ventana',
  middle: 'centro',
  aisle: 'pasillo'
}

const STATUS_TEXT: Record<SeatVisual, string> = {
  available: 'disponible. Presiona para reservarlo.',
  mine: 'reservado por ti. Presiona para liberarlo.',
  held: 'reservado por otro pasajero.',
  sold: 'vendido.'
}

export function toSeatViewModel(seat: SeatLike): SeatViewModel {
  const visual = VISUAL[seat.state]
  return {
    visual,
    interactive: visual === 'available' || visual === 'mine',
    ariaLabel: `Asiento ${seat.label}, ${POSITION_TEXT[seatPosition(seat.column)]}, ${STATUS_TEXT[visual]}`
  }
}

export const LEGEND: ReadonlyArray<{ visual: SeatVisual; label: string }> = [
  { visual: 'available', label: 'Disponible' },
  { visual: 'mine', label: 'Tu asiento' },
  { visual: 'held', label: 'Reservado por otra persona' },
  { visual: 'sold', label: 'Vendido' }
]
