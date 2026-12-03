import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { seedFlights } from '@/prisma/seed-flights'
import { PrismaFlightsRepository } from '@/src/flights/infrastructure/repositories/flights.repository'
import { createTestPrisma, hasTestDatabase, truncateAll } from './helpers/test-db'

describe.skipIf(!hasTestDatabase)('PrismaFlightsRepository', () => {
  const prisma = hasTestDatabase ? createTestPrisma() : (undefined as never)
  const repository = new PrismaFlightsRepository(prisma)

  beforeAll(async () => {
    await truncateAll(prisma)
    await seedFlights(prisma)
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  test('lists seeded flights ordered by departure', async () => {
    const flights = await repository.list()

    expect(flights.length).toBeGreaterThanOrEqual(4)
    const times = flights.map((flight) => flight.departsAt.getTime())
    expect(times).toEqual([...times].sort((a, b) => a - b))
    expect(flights[0].priceCents).toBeGreaterThan(0)
  })

  test('does not expose seat state on catalog models', async () => {
    const [flight] = await repository.list()

    expect(Object.keys(flight).sort()).toEqual(
      ['arrivesAt', 'code', 'currency', 'departsAt', 'destination', 'id', 'origin', 'priceCents'].sort()
    )
  })

  test('finds a flight by id', async () => {
    const [first] = await repository.list()

    const found = await repository.findById(first.id)

    expect(found?.code).toBe(first.code)
  })

  test('returns null for an unknown id', async () => {
    expect(await repository.findById('cmpmissing000000000000000')).toBeNull()
  })
})
