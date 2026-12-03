import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import { getSeatMapUseCase } from '@/src/booking/application/use-cases/get-seat-map.use-case'
import { PrismaSeatInventoryRepository } from '@/src/booking/infrastructure/repositories/seat-inventory.repository'
import { FakeCurrentUser } from '../fakes/fake-current-user'
import { createBookingFixture } from './helpers/booking-fixture'
import { createTestPrisma, hasTestDatabase, truncateAll } from './helpers/test-db'

describe.skipIf(!hasTestDatabase)('PrismaSeatInventoryRepository release and seat map', () => {
  const prisma = hasTestDatabase ? createTestPrisma() : (undefined as never)
  const repository = new PrismaSeatInventoryRepository(prisma)

  beforeEach(async () => {
    await truncateAll(prisma)
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  const hold = (seatId: string, userId: string) => repository.hold({ seatId, userId, holdSeconds: 300 })

  describe('release', () => {
    test('releases the own HELD seat and expires its booking', async () => {
      const { users, seats } = await createBookingFixture(prisma)
      const { bookingId } = await hold(seats[0].id, users[0].id)

      expect(await repository.release({ seatId: seats[0].id, userId: users[0].id })).toBe(true)

      const seat = await prisma.seat.findUniqueOrThrow({ where: { id: seats[0].id } })
      expect(seat).toMatchObject({ status: 'AVAILABLE', holderId: null, holdExpiresAt: null })
      expect(await prisma.booking.findUniqueOrThrow({ where: { id: bookingId } })).toMatchObject({
        status: 'EXPIRED',
        activeSeatId: null
      })
    })

    test('does not release a seat held by another user', async () => {
      const { users, seats } = await createBookingFixture(prisma)
      await hold(seats[0].id, users[1].id)

      expect(await repository.release({ seatId: seats[0].id, userId: users[0].id })).toBe(false)

      const seat = await prisma.seat.findUniqueOrThrow({ where: { id: seats[0].id } })
      expect(seat).toMatchObject({ status: 'HELD', holderId: users[1].id })
    })

    test('does not release a PAYMENT_PENDING seat', async () => {
      const { users, seats } = await createBookingFixture(prisma)
      await hold(seats[0].id, users[0].id)
      await prisma.seat.update({ where: { id: seats[0].id }, data: { status: 'PAYMENT_PENDING' } })

      expect(await repository.release({ seatId: seats[0].id, userId: users[0].id })).toBe(false)
      expect((await prisma.seat.findUniqueOrThrow({ where: { id: seats[0].id } })).status).toBe('PAYMENT_PENDING')
    })

    test('lets the user hold another seat right after releasing', async () => {
      const { users, seats } = await createBookingFixture(prisma)
      await hold(seats[0].id, users[0].id)
      await repository.release({ seatId: seats[0].id, userId: users[0].id })

      expect((await hold(seats[1].id, users[0].id)).seatId).toBe(seats[1].id)
    })
  })

  describe('getSeatMap', () => {
    test('returns only the flight seats plus the database clock', async () => {
      const { seats, flight } = await createBookingFixture(prisma, 1, 3)

      const { seats: rows, dbNow } = await repository.getSeatMap(flight.id)

      expect(rows.map((row) => row.id).sort()).toEqual(seats.map((seat) => seat.id).sort())
      expect(Math.abs(dbNow.getTime() - Date.now())).toBeLessThan(5000)
      expect(await repository.getSeatMap('cmpmissing000000000000000')).toEqual({ seats: [], dbNow: expect.any(Date) })
    })

    test('reports an expired HELD seat as available through the use case', async () => {
      const { users, seats, flight } = await createBookingFixture(prisma)
      await hold(seats[0].id, users[0].id)
      await hold(seats[1].id, users[1].id)
      await prisma.$executeRaw`
        UPDATE "seat" SET "holdExpiresAt" = (now() AT TIME ZONE 'UTC') - interval '1 second' WHERE id = ${seats[0].id}`

      const getSeatMap = getSeatMapUseCase(new FakeCurrentUser(users[1].id), repository)
      const { seats: views } = await getSeatMap(flight.id)

      const state = (id: string) => views.find((view) => view.id === id)?.state
      expect(state(seats[0].id)).toBe('available')
      expect(state(seats[1].id)).toBe('mine')
      expect(state(seats[2].id)).toBe('available')
    })

    test('exposes the active booking id only to the holder', async () => {
      const { users, seats, flight } = await createBookingFixture(prisma)
      const { bookingId } = await hold(seats[0].id, users[0].id)

      const bookingIdFor = async (userId: string) => {
        const { seats: views } = await getSeatMapUseCase(new FakeCurrentUser(userId), repository)(flight.id)
        return views.find((view) => view.id === seats[0].id)?.bookingId
      }

      expect(await bookingIdFor(users[0].id)).toBe(bookingId)
      expect(await bookingIdFor(users[1].id)).toBeNull()
    })
  })
})
