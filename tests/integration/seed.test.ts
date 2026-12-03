import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import { seedFlights } from '@/prisma/seed-flights'
import {
  createTestPrisma,
  hasTestDatabase,
  truncateAll
} from './helpers/test-db'

describe.skipIf(!hasTestDatabase)('seedFlights', () => {
  const prisma = hasTestDatabase ? createTestPrisma() : (undefined as never)

  beforeEach(async () => {
    await truncateAll(prisma)
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  test('creates flights with all seats available', async () => {
    await seedFlights(prisma)

    const flights = await prisma.flight.count()
    const seats = await prisma.seat.count()
    const unavailable = await prisma.seat.count({
      where: { status: { not: 'AVAILABLE' } }
    })

    expect(flights).toBeGreaterThanOrEqual(4)
    expect(seats).toBe(flights * 30)
    expect(unavailable).toBe(0)
  })

  test('is idempotent: running twice leaves counts unchanged', async () => {
    await seedFlights(prisma)
    const flightsAfterFirst = await prisma.flight.count()
    const seatsAfterFirst = await prisma.seat.count()

    await seedFlights(prisma)

    expect(await prisma.flight.count()).toBe(flightsAfterFirst)
    expect(await prisma.seat.count()).toBe(seatsAfterFirst)
    expect(await prisma.seat.count({ where: { status: { not: 'AVAILABLE' } } })).toBe(0)
  })
})
