import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import { ActiveHoldExistsError, SeatUnavailableError } from '@/src/booking/entities/errors/booking.errors'
import { PrismaSeatInventoryRepository } from '@/src/booking/infrastructure/repositories/seat-inventory.repository'
import { createBookingFixture } from './helpers/booking-fixture'
import { createTestPrisma, hasTestDatabase, truncateAll } from './helpers/test-db'

const HOLD_SECONDS = 300

describe.skipIf(!hasTestDatabase)('PrismaSeatInventoryRepository.hold', () => {
  const prisma = hasTestDatabase ? createTestPrisma() : (undefined as never)
  const repository = new PrismaSeatInventoryRepository(prisma)

  beforeEach(async () => {
    await truncateAll(prisma)
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  const hold = (seatId: string, userId: string) => repository.hold({ seatId, userId, holdSeconds: HOLD_SECONDS })

  // Moves a hold relative to the database clock, never the app clock.
  const setHoldExpiry = (seatId: string, sqlOffset: string) =>
    prisma.$executeRawUnsafe(
      `UPDATE "seat" SET "holdExpiresAt" = (now() AT TIME ZONE 'UTC') + interval '${sqlOffset}' WHERE id = $1`,
      seatId
    )

  test('20 concurrent holds on one seat produce exactly one winner', async () => {
    const { users, seats } = await createBookingFixture(prisma, 20, 1)

    const results = await Promise.allSettled(users.map((user) => hold(seats[0].id, user.id)))

    const winners = results.filter((result) => result.status === 'fulfilled')
    const losers = results.filter((result) => result.status === 'rejected')
    expect(winners).toHaveLength(1)
    expect(losers).toHaveLength(19)
    for (const loser of losers) expect(loser.reason).toBeInstanceOf(SeatUnavailableError)

    const winnerHold = (winners[0] as PromiseFulfilledResult<Awaited<ReturnType<typeof hold>>>).value
    const seat = await prisma.seat.findUniqueOrThrow({ where: { id: seats[0].id } })
    const bookings = await prisma.booking.findMany({ where: { seatId: seats[0].id } })
    expect(seat.status).toBe('HELD')
    expect(bookings).toHaveLength(1)
    expect(bookings[0]).toMatchObject({
      id: winnerHold.bookingId,
      userId: seat.holderId,
      status: 'PENDING',
      activeSeatId: seats[0].id,
      amountCents: 12345,
      currency: 'usd'
    })
  }, 30_000)

  test('holds an available seat until the database now plus the hold seconds', async () => {
    const { users, seats } = await createBookingFixture(prisma)

    const result = await hold(seats[0].id, users[0].id)

    const [{ remaining }] = await prisma.$queryRaw<{ remaining: number }[]>`
      SELECT extract(epoch FROM ("holdExpiresAt" - (now() AT TIME ZONE 'UTC')))::float AS remaining
      FROM "seat" WHERE id = ${seats[0].id}`
    expect(remaining).toBeGreaterThan(HOLD_SECONDS - 5)
    expect(remaining).toBeLessThanOrEqual(HOLD_SECONDS)
    expect(result.seatId).toBe(seats[0].id)
  })

  test('takes over an expired hold with no background job and expires the old booking', async () => {
    const { users, seats } = await createBookingFixture(prisma)
    const first = await hold(seats[0].id, users[0].id)
    await setHoldExpiry(seats[0].id, '-1 second')

    const second = await hold(seats[0].id, users[1].id)

    const seat = await prisma.seat.findUniqueOrThrow({ where: { id: seats[0].id } })
    expect(seat.holderId).toBe(users[1].id)
    const oldBooking = await prisma.booking.findUniqueOrThrow({ where: { id: first.bookingId } })
    expect(oldBooking).toMatchObject({ status: 'EXPIRED', activeSeatId: null })
    const newBooking = await prisma.booking.findUniqueOrThrow({ where: { id: second.bookingId } })
    expect(newBooking).toMatchObject({ status: 'PENDING', activeSeatId: seats[0].id })
  })

  test('expiry follows the database clock, not the app clock', async () => {
    const { users, seats } = await createBookingFixture(prisma)
    await hold(seats[0].id, users[0].id)
    await setHoldExpiry(seats[0].id, '1 hour')
    const realNow = Date.now
    Date.now = () => new Date('2099-01-01T00:00:00Z').getTime()

    try {
      await expect(hold(seats[0].id, users[1].id)).rejects.toBeInstanceOf(SeatUnavailableError)
    } finally {
      Date.now = realNow
    }
  })

  test('re-holding the own seat is idempotent and does not extend the expiry', async () => {
    const { users, seats } = await createBookingFixture(prisma)
    const first = await hold(seats[0].id, users[0].id)
    await setHoldExpiry(seats[0].id, '60 seconds')
    const before = await prisma.seat.findUniqueOrThrow({ where: { id: seats[0].id } })

    const second = await hold(seats[0].id, users[0].id)

    expect(second.bookingId).toBe(first.bookingId)
    expect(second.holdExpiresAt).toEqual(before.holdExpiresAt!)
    expect(await prisma.booking.count()).toBe(1)
  })

  test('blocks a second seat while a hold is active, and allows it once expired', async () => {
    const { users, seats } = await createBookingFixture(prisma)
    await hold(seats[0].id, users[0].id)

    await expect(hold(seats[1].id, users[0].id)).rejects.toBeInstanceOf(ActiveHoldExistsError)
    expect((await prisma.seat.findUniqueOrThrow({ where: { id: seats[1].id } })).status).toBe('AVAILABLE')

    await setHoldExpiry(seats[0].id, '-1 second')
    const result = await hold(seats[1].id, users[0].id)
    expect(result.seatId).toBe(seats[1].id)
  })

  test('concurrent holds by one user on different seats allow only one', async () => {
    const { users, seats } = await createBookingFixture(prisma, 1, 3)

    const results = await Promise.allSettled(seats.map((seat) => hold(seat.id, users[0].id)))

    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const rejected = results.filter((result) => result.status === 'rejected')
    for (const result of rejected) expect(result.reason).toBeInstanceOf(ActiveHoldExistsError)
    expect(await prisma.seat.count({ where: { holderId: users[0].id } })).toBe(1)
  })

  test('a PAYMENT_PENDING seat counts as an active hold and is never takeable', async () => {
    const { users, seats } = await createBookingFixture(prisma)
    await hold(seats[0].id, users[0].id)
    await prisma.seat.update({ where: { id: seats[0].id }, data: { status: 'PAYMENT_PENDING' } })
    await setHoldExpiry(seats[0].id, '-1 hour')

    await expect(hold(seats[1].id, users[0].id)).rejects.toBeInstanceOf(ActiveHoldExistsError)
    await expect(hold(seats[0].id, users[1].id)).rejects.toBeInstanceOf(SeatUnavailableError)
  })

  test('a sold seat is not holdable', async () => {
    const { users, seats } = await createBookingFixture(prisma)
    await prisma.seat.update({ where: { id: seats[0].id }, data: { status: 'SOLD', holderId: users[1].id } })

    await expect(hold(seats[0].id, users[0].id)).rejects.toBeInstanceOf(SeatUnavailableError)
  })

  test('an unknown seat is unavailable', async () => {
    const { users } = await createBookingFixture(prisma)

    await expect(hold('cmpmissing000000000000000', users[0].id)).rejects.toBeInstanceOf(SeatUnavailableError)
  })
})
