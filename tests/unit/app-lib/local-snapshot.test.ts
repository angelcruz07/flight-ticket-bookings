import { describe, expect, test } from 'bun:test'
import {
  FLIGHTS_KEY,
  HOLD_KEY,
  clearHoldSnapshot,
  readFlightsSnapshot,
  readHoldSnapshot,
  writeFlightsSnapshot,
  writeHoldSnapshot,
  type SnapshotStorage
} from '@/app/_lib/local-snapshot'

function fakeStorage(initial: Record<string, string> = {}): SnapshotStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key)
  }
}

const flight = {
  id: 'f1',
  code: 'ND101',
  origin: 'Mexico City',
  destination: 'Madrid',
  departsAt: '2027-03-01T08:00:00.000Z',
  arrivesAt: '2027-03-01T20:00:00.000Z',
  priceCents: 32000,
  currency: 'usd'
}

const hold = {
  bookingId: 'b1',
  flightId: 'f1',
  seatLabel: '3C',
  holdExpiresAt: '2027-03-01T08:05:00.000Z'
}

describe('flights snapshot', () => {
  test('uses versioned keys', () => {
    expect(FLIGHTS_KEY).toBe('ftb:v1:flights')
    expect(HOLD_KEY).toBe('ftb:v1:hold')
  })

  test('round-trips flights with the save time', () => {
    const storage = fakeStorage()
    writeFlightsSnapshot(storage, [flight], new Date('2027-02-01T10:30:00.000Z'))
    expect(readFlightsSnapshot(storage)).toEqual({ flights: [flight], savedAt: '2027-02-01T10:30:00.000Z' })
  })

  test('returns null when nothing is stored', () => {
    expect(readFlightsSnapshot(fakeStorage())).toBeNull()
  })

  test('returns null for corrupt JSON without throwing', () => {
    expect(readFlightsSnapshot(fakeStorage({ [FLIGHTS_KEY]: '{not json' }))).toBeNull()
  })

  test('returns null for a different version', () => {
    const stored = JSON.stringify({ version: 2, savedAt: '2027-02-01T10:30:00.000Z', flights: [flight] })
    expect(readFlightsSnapshot(fakeStorage({ [FLIGHTS_KEY]: stored }))).toBeNull()
  })

  test('returns null when the payload fails validation', () => {
    const stored = JSON.stringify({ version: 1, savedAt: 'x', flights: [{ id: 1 }] })
    expect(readFlightsSnapshot(fakeStorage({ [FLIGHTS_KEY]: stored }))).toBeNull()
  })

  test('swallows storage failures on write', () => {
    const storage: SnapshotStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
      removeItem: () => {}
    }
    expect(() => writeFlightsSnapshot(storage, [flight], new Date())).not.toThrow()
  })
})

describe('hold snapshot', () => {
  test('round-trips the hold summary', () => {
    const storage = fakeStorage()
    writeHoldSnapshot(storage, hold, new Date('2027-03-01T08:00:10.000Z'))
    expect(readHoldSnapshot(storage)).toEqual({ ...hold, savedAt: '2027-03-01T08:00:10.000Z' })
  })

  test('never stores seat availability', () => {
    const storage = fakeStorage()
    writeHoldSnapshot(storage, hold, new Date())
    writeFlightsSnapshot(storage, [flight], new Date())
    const raw = [...storage.data.values()].join(' ').toLowerCase()
    expect(raw).not.toContain('available')
    expect(raw).not.toContain('seats')
    expect(raw).not.toContain('"state"')
  })

  test('returns null for corrupt, wrong-version or invalid data', () => {
    expect(readHoldSnapshot(fakeStorage({ [HOLD_KEY]: 'nope' }))).toBeNull()
    expect(readHoldSnapshot(fakeStorage({ [HOLD_KEY]: JSON.stringify({ version: 9, ...hold }) }))).toBeNull()
    expect(readHoldSnapshot(fakeStorage({ [HOLD_KEY]: JSON.stringify({ version: 1, bookingId: 5 }) }))).toBeNull()
  })

  test('clears on settlement', () => {
    const storage = fakeStorage()
    writeHoldSnapshot(storage, hold, new Date())
    clearHoldSnapshot(storage)
    expect(readHoldSnapshot(storage)).toBeNull()
  })
})
