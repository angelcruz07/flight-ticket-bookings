import { describe, expect, test } from 'bun:test'
import { buildSeedFlights } from '@/prisma/seed-data'

describe('buildSeedFlights', () => {
  const flights = buildSeedFlights()

  test('returns between 4 and 6 flights', () => {
    expect(flights.length).toBeGreaterThanOrEqual(4)
    expect(flights.length).toBeLessThanOrEqual(6)
  })

  test('uses unique flight codes', () => {
    const codes = flights.map((flight) => flight.code)
    expect(new Set(codes).size).toBe(codes.length)
  })

  test('gives every flight 30 seats (rows 1-5, columns A-F)', () => {
    for (const flight of flights) {
      expect(flight.seats).toHaveLength(30)
      const rows = new Set(flight.seats.map((seat) => seat.row))
      const columns = new Set(flight.seats.map((seat) => seat.column))
      expect([...rows].sort()).toEqual([1, 2, 3, 4, 5])
      expect([...columns].sort()).toEqual(['A', 'B', 'C', 'D', 'E', 'F'])
    }
  })

  test('uses unique seat labels per flight that match row and column', () => {
    for (const flight of flights) {
      const labels = flight.seats.map((seat) => seat.label)
      expect(new Set(labels).size).toBe(labels.length)
      for (const seat of flight.seats) {
        expect(seat.label).toBe(`${seat.row}${seat.column}`)
      }
    }
  })

  test('prices every flight above zero', () => {
    for (const flight of flights) {
      expect(flight.priceCents).toBeGreaterThan(0)
    }
  })

  test('schedules arrival after departure', () => {
    for (const flight of flights) {
      expect(flight.arrivesAt.getTime()).toBeGreaterThan(flight.departsAt.getTime())
    }
  })

  test('is deterministic across calls', () => {
    expect(buildSeedFlights()).toEqual(flights)
  })
})
