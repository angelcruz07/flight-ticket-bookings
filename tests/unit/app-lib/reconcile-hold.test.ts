import { describe, expect, test } from 'bun:test'
import { formatSavedTime, outdatedMarker, reconcileHold } from '@/app/_lib/reconcile-hold'

const stored = {
  bookingId: 'b1',
  flightId: 'f1',
  seatLabel: '3C',
  holdExpiresAt: '2027-03-01T10:05:00.000Z',
  savedAt: '2027-03-01T10:00:00.000Z'
}

const seat = (label: string, state: 'available' | 'mine' | 'held' | 'sold', holdExpiresAt: string | null = null) => ({
  bookingId: state === 'mine' ? `booking-${label}` : null,
  id: `seat-${label}`,
  label,
  state,
  holdExpiresAt
})

describe('reconcileHold', () => {
  test('server confirms the same hold: keep the snapshot and use the server expiry', () => {
    const result = reconcileHold(stored, 'f1', [seat('3C', 'mine', '2027-03-01T10:05:00.000Z'), seat('3D', 'available')])
    expect(result.hold).toEqual({
      seatId: 'seat-3C',
      seatLabel: '3C',
      bookingId: 'booking-3C',
      holdExpiresAt: '2027-03-01T10:05:00.000Z'
    })
    expect(result.storage).toBe('keep')
  })

  test('server has no hold for me: the stored hold is cleared and nothing is shown', () => {
    const result = reconcileHold(stored, 'f1', [seat('3C', 'available'), seat('3D', 'held')])
    expect(result.hold).toBeNull()
    expect(result.storage).toBe('clear')
  })

  test('server says the seat is now someone else, sold or expired: still cleared', () => {
    expect(reconcileHold(stored, 'f1', [seat('3C', 'sold')]).storage).toBe('clear')
    expect(reconcileHold(stored, 'f1', [seat('3C', 'held')]).hold).toBeNull()
  })

  test('a stale snapshot never invents a hold the server does not report', () => {
    const result = reconcileHold(stored, 'f1', [])
    expect(result.hold).toBeNull()
  })

  test('server reports a different seat of mine than the snapshot: the server wins and the snapshot is cleared', () => {
    const result = reconcileHold(stored, 'f1', [seat('4A', 'mine', '2027-03-01T10:09:00.000Z')])
    expect(result.hold?.seatLabel).toBe('4A')
    expect(result.storage).toBe('clear')
  })

  test('with no snapshot the server alone decides', () => {
    expect(reconcileHold(null, 'f1', [seat('1A', 'mine', '2027-03-01T10:09:00.000Z')]).hold?.seatLabel).toBe('1A')
    expect(reconcileHold(null, 'f1', [seat('1A', 'available')])).toEqual({ hold: null, storage: 'keep' })
  })

  test('a snapshot for another flight is left alone', () => {
    const result = reconcileHold({ ...stored, flightId: 'other' }, 'f1', [seat('3C', 'available')])
    expect(result.storage).toBe('keep')
  })

  test('a mine seat without expiry (payment in progress) is still the server hold', () => {
    const result = reconcileHold(stored, 'f1', [seat('3C', 'mine', null)])
    expect(result.hold).toEqual({ seatId: 'seat-3C', seatLabel: '3C', bookingId: 'booking-3C', holdExpiresAt: null })
  })
})

describe('outdatedMarker', () => {
  const snapshot = { flights: [], savedAt: '2027-03-01T14:02:00.000Z' }

  test('only appears while offline and a snapshot exists', () => {
    expect(outdatedMarker(snapshot, true, 'UTC')).toBeNull()
    expect(outdatedMarker(null, false, 'UTC')).toBeNull()
    expect(outdatedMarker(snapshot, false, 'UTC')).toBe('Guardado a las 14:02')
  })
})

describe('formatSavedTime', () => {
  test('formats HH:MM in 24h time', () => {
    expect(formatSavedTime('2027-03-01T09:05:00.000Z', 'UTC')).toBe('09:05')
  })
})
