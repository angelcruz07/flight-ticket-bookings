import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import {
  createTestPrisma,
  hasTestDatabase,
  truncateAll
} from './helpers/test-db'

describe.skipIf(!hasTestDatabase)('schema constraints', () => {
  const prisma = hasTestDatabase ? createTestPrisma() : (undefined as never)

  beforeEach(async () => {
    await truncateAll(prisma)
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  async function createFixture() {
    const user = await prisma.user.create({
      data: { id: 'user-1', name: 'Ada', email: 'ada@example.com' }
    })
    const flight = await prisma.flight.create({
      data: {
        code: 'FB999',
        origin: 'A',
        destination: 'B',
        departsAt: new Date('2027-01-01T00:00:00Z'),
        arrivesAt: new Date('2027-01-01T02:00:00Z'),
        priceCents: 1000
      }
    })
    const seat = await prisma.seat.create({
      data: { flightId: flight.id, label: '1A', row: 1, column: 'A' }
    })
    return { user, flight, seat }
  }

  test('rejects two bookings with the same non-null activeSeatId', async () => {
    const { user, flight, seat } = await createFixture()
    const data = {
      userId: user.id,
      seatId: seat.id,
      flightId: flight.id,
      activeSeatId: seat.id,
      amountCents: 1000,
      currency: 'usd'
    }

    await prisma.booking.create({ data })

    // Prisma returns a lazy thenable; wrap it so `rejects` sees a real Promise.
    const duplicate = (async () => prisma.booking.create({ data }))()

    await expect(duplicate).rejects.toThrow()
  })

  test('accepts many bookings with activeSeatId NULL for the same seat', async () => {
    const { user, flight, seat } = await createFixture()
    const data = {
      userId: user.id,
      seatId: seat.id,
      flightId: flight.id,
      activeSeatId: null,
      status: 'EXPIRED' as const,
      amountCents: 1000,
      currency: 'usd'
    }

    await prisma.booking.create({ data })
    await prisma.booking.create({ data })

    expect(await prisma.booking.count({ where: { seatId: seat.id } })).toBe(2)
  })
})
