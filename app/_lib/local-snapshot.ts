import { z } from 'zod'

// Versioned keys: bump the version to invalidate every stored shape at once.
export const FLIGHTS_KEY = 'ftb:v1:flights'
export const HOLD_KEY = 'ftb:v1:hold'
const VERSION = 1

export interface SnapshotStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

// The flight catalog only. Seat availability is never persisted: it is always read from the server.
const flightSchema = z.object({
  id: z.string(),
  code: z.string(),
  origin: z.string(),
  destination: z.string(),
  departsAt: z.string(),
  arrivesAt: z.string(),
  priceCents: z.number(),
  currency: z.string()
})

const flightsSnapshotSchema = z.object({
  version: z.literal(VERSION),
  savedAt: z.string(),
  flights: z.array(flightSchema)
})

// A hold summary for display while offline. It is a hint, never an authority.
const holdSchema = z.object({
  bookingId: z.string(),
  flightId: z.string(),
  seatLabel: z.string(),
  holdExpiresAt: z.string()
})

const holdSnapshotSchema = holdSchema.extend({
  version: z.literal(VERSION),
  savedAt: z.string()
})

export type FlightSnapshotItem = z.infer<typeof flightSchema>
export type FlightsSnapshot = { flights: FlightSnapshotItem[]; savedAt: string }
export type HoldSummary = z.infer<typeof holdSchema>
export type HoldSnapshot = HoldSummary & { savedAt: string }

function readJson(storage: SnapshotStorage, key: string): unknown {
  try {
    const raw = storage.getItem(key)
    return raw === null ? null : JSON.parse(raw)
  } catch {
    return null
  }
}

function writeJson(storage: SnapshotStorage, key: string, value: unknown): void {
  try {
    storage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage may be full or blocked; snapshots are best effort.
  }
}

export function writeFlightsSnapshot(storage: SnapshotStorage, flights: FlightSnapshotItem[], now: Date): void {
  writeJson(storage, FLIGHTS_KEY, { version: VERSION, savedAt: now.toISOString(), flights })
}

export function readFlightsSnapshot(storage: SnapshotStorage): FlightsSnapshot | null {
  const parsed = flightsSnapshotSchema.safeParse(readJson(storage, FLIGHTS_KEY))
  if (!parsed.success) return null
  return { flights: parsed.data.flights, savedAt: parsed.data.savedAt }
}

export function writeHoldSnapshot(storage: SnapshotStorage, hold: HoldSummary, now: Date): void {
  writeJson(storage, HOLD_KEY, { version: VERSION, savedAt: now.toISOString(), ...hold })
}

export function readHoldSnapshot(storage: SnapshotStorage): HoldSnapshot | null {
  const parsed = holdSnapshotSchema.safeParse(readJson(storage, HOLD_KEY))
  if (!parsed.success) return null
  const { bookingId, flightId, seatLabel, holdExpiresAt, savedAt } = parsed.data
  return { bookingId, flightId, seatLabel, holdExpiresAt, savedAt }
}

export function clearHoldSnapshot(storage: SnapshotStorage): void {
  try {
    storage.removeItem(HOLD_KEY)
  } catch {
    // Nothing to clean if storage is unavailable.
  }
}
