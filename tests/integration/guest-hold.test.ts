import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import { SeatUnavailableError } from '@/src/booking/entities/errors/booking.errors'
import { PrismaGuestBookingsTransfer } from '@/src/booking/infrastructure/repositories/guest-bookings-transfer'
import { PrismaSeatInventoryRepository } from '@/src/booking/infrastructure/repositories/seat-inventory.repository'
import { createBookingFixture } from './helpers/booking-fixture'
import { createTestPrisma, hasTestDatabase, truncateAll } from './helpers/test-db'

describe.skipIf(!hasTestDatabase)('guest users', () => {
  const prisma = hasTestDatabase ? createTestPrisma() : (undefined as never)
  const inventory = new PrismaSeatInventoryRepository(prisma)
  const transfer = new PrismaGuestBookingsTransfer(prisma)

  beforeEach(async () => {
    await truncateAll(prisma)
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  const createGuest = (id: string) =>
    prisma.user.create({ data: { id, name: 'Anonymous', email: `${id}@anonymous.placeholder.invalid`, isAnonymous: true } })

  test('a guest can hold a seat', async () => {
    const { seats } = await createBookingFixture(prisma, 0, 1)
    await createGuest('guest-1')

    const hold = await inventory.hold({ seatId: seats[0].id, userId: 'guest-1', holdSeconds: 300 })

    const seat = await prisma.seat.findUniqueOrThrow({ where: { id: seats[0].id } })
    expect(seat).toMatchObject({ status: 'HELD', holderId: 'guest-1' })
    expect(hold.seatId).toBe(seats[0].id)
  })

  test('two concurrent guests on one seat yield exactly one winner', async () => {
    const { seats } = await createBookingFixture(prisma, 0, 1)
    await Promise.all([createGuest('guest-1'), createGuest('guest-2')])

    const results = await Promise.allSettled(
      ['guest-1', 'guest-2'].map((userId) => inventory.hold({ seatId: seats[0].id, userId, holdSeconds: 300 }))
    )

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const loser = results.find((r) => r.status === 'rejected') as PromiseRejectedResult
    expect(loser.reason).toBeInstanceOf(SeatUnavailableError)
    expect(await prisma.booking.count({ where: { seatId: seats[0].id } })).toBe(1)
  })

  test('linking moves the guest hold and booking to the new user', async () => {
    const { seats } = await createBookingFixture(prisma, 1, 1)
    await createGuest('guest-1')
    const hold = await inventory.hold({ seatId: seats[0].id, userId: 'guest-1', holdSeconds: 300 })

    await transfer.transfer({ fromUserId: 'guest-1', toUserId: 'user-1' })
    await prisma.user.delete({ where: { id: 'guest-1' } })

    const seat = await prisma.seat.findUniqueOrThrow({ where: { id: seats[0].id } })
    const booking = await prisma.booking.findUniqueOrThrow({ where: { id: hold.bookingId } })
    expect(seat).toMatchObject({ status: 'HELD', holderId: 'user-1' })
    expect(booking).toMatchObject({ userId: 'user-1', status: 'PENDING', activeSeatId: seats[0].id })
  })

  test('linking releases the guest hold when the new user already holds a seat', async () => {
    const { seats } = await createBookingFixture(prisma, 1, 2)
    await createGuest('guest-1')
    await inventory.hold({ seatId: seats[0].id, userId: 'user-1', holdSeconds: 300 })
    const guestHold = await inventory.hold({ seatId: seats[1].id, userId: 'guest-1', holdSeconds: 300 })

    await transfer.transfer({ fromUserId: 'guest-1', toUserId: 'user-1' })
    await prisma.user.delete({ where: { id: 'guest-1' } })

    const guestSeat = await prisma.seat.findUniqueOrThrow({ where: { id: seats[1].id } })
    expect(guestSeat).toMatchObject({ status: 'AVAILABLE', holderId: null })
    const guestBooking = await prisma.booking.findUniqueOrThrow({ where: { id: guestHold.bookingId } })
    expect(guestBooking).toMatchObject({ status: 'EXPIRED', activeSeatId: null })
    const kept = await prisma.seat.findUniqueOrThrow({ where: { id: seats[0].id } })
    expect(kept).toMatchObject({ status: 'HELD', holderId: 'user-1' })
  })

  test('linking keeps a confirmed guest booking instead of cascading it away', async () => {
    const { seats } = await createBookingFixture(prisma, 1, 1)
    await createGuest('guest-1')
    const hold = await inventory.hold({ seatId: seats[0].id, userId: 'guest-1', holdSeconds: 300 })
    await prisma.booking.update({ where: { id: hold.bookingId }, data: { status: 'CONFIRMED' } })
    await prisma.seat.update({ where: { id: seats[0].id }, data: { status: 'SOLD', holdExpiresAt: null } })

    await transfer.transfer({ fromUserId: 'guest-1', toUserId: 'user-1' })
    await prisma.user.delete({ where: { id: 'guest-1' } })

    const booking = await prisma.booking.findUniqueOrThrow({ where: { id: hold.bookingId } })
    expect(booking).toMatchObject({ userId: 'user-1', status: 'CONFIRMED' })
    expect((await prisma.seat.findUniqueOrThrow({ where: { id: seats[0].id } })).holderId).toBe('user-1')
  })
})
