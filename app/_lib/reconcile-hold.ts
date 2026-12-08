import type { FlightsSnapshot, HoldSnapshot } from './local-snapshot'

export interface ServerSeat {
  id: string
  label: string
  state: 'available' | 'held' | 'mine' | 'pending' | 'sold'
  holdExpiresAt: string | null
  bookingId: string | null
}

export interface ServerHold {
  seatId: string
  seatLabel: string
  bookingId: string | null
  // Null while a payment is in progress: the seat is still mine but the timer no longer applies.
  holdExpiresAt: string | null
}

export interface Reconciliation {
  hold: ServerHold | null
  // What to do with the stored hold hint.
  storage: 'keep' | 'clear'
}

// The server is the only authority. The stored snapshot is a hint that can only be confirmed or discarded,
// never promoted to a hold the server does not report.
export function reconcileHold(
  stored: HoldSnapshot | null,
  flightId: string,
  serverSeats: ServerSeat[]
): Reconciliation {
  const mine = serverSeats.find((seat) => seat.state === 'mine')
  const hold: ServerHold | null = mine
    ? { seatId: mine.id, seatLabel: mine.label, bookingId: mine.bookingId, holdExpiresAt: mine.holdExpiresAt }
    : null

  if (!stored || stored.flightId !== flightId) return { hold, storage: 'keep' }

  const confirmed = hold !== null && hold.seatLabel === stored.seatLabel
  return { hold, storage: confirmed ? 'keep' : 'clear' }
}

export function formatSavedTime(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone }).format(
    new Date(iso)
  )
}

// Shown only when the connection is gone: online, the data on screen is live and needs no caveat.
export function outdatedMarker(
  snapshot: Pick<FlightsSnapshot, 'savedAt'> | null,
  online: boolean,
  timeZone?: string
): string | null {
  if (online || !snapshot) return null
  return `Guardado a las ${formatSavedTime(snapshot.savedAt, timeZone)}`
}
