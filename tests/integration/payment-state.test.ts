import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import { PrismaBookingsRepository } from '@/src/booking/infrastructure/repositories/bookings.repository'
import { PrismaSeatInventoryRepository } from '@/src/booking/infrastructure/repositories/seat-inventory.repository'
import { createBookingFixture } from './helpers/booking-fixture'
import { createTestPrisma, hasTestDatabase, truncateAll } from './helpers/test-db'

describe.skipIf(!hasTestDatabase)('payment state persistence', () => {
  const prisma = hasTestDatabase ? createTestPrisma() : (undefined as never)
  const inventory = new PrismaSeatInventoryRepository(prisma)
  const bookings = new PrismaBookingsRepository(prisma)

  beforeEach(async () => {
    await truncateAll(prisma)
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  const hold = (seatId: string, userId: string) => inventory.hold({ seatId, userId, holdSeconds: 300 })
  const expireHold = (seatId: string) =>
    prisma.$executeRaw`UPDATE "seat" SET "holdExpiresAt" = (now() AT TIME ZONE 'UTC') - interval '1 second' WHERE id = ${seatId}`
  const attachPayment = (bookingId: string) =>
    bookings.attachPayment({ bookingId, paymentIntentId: `pi_${bookingId}`, idempotencyKey: `booking:${bookingId}`, amountCents: 12345 })
  const seatOf = (seatId: string) => prisma.seat.findUniqueOrThrow({ where: { id: seatId } })

  describe('markPaymentPending', () => {
    test('moves an active hold to PAYMENT_PENDING and is idempotent', async () => {
      const { users, seats } = await createBookingFixture(prisma)
      const { bookingId } = await hold(seats[0].id, users[0].id)

      expect(await inventory.markPaymentPending({ bookingId, userId: users[0].id })).toBe(true)
      expect(await inventory.markPaymentPending({ bookingId, userId: users[0].id })).toBe(true)
      expect((await seatOf(seats[0].id)).status).toBe('PAYMENT_PENDING')
    })

    test('refuses an expired hold', async () => {
      const { users, seats } = await createBookingFixture(prisma)
      const { bookingId } = await hold(seats[0].id, users[0].id)
      await expireHold(seats[0].id)

      expect(await inventory.markPaymentPending({ bookingId, userId: users[0].id })).toBe(false)
      expect((await seatOf(seats[0].id)).status).toBe('HELD')
    })

    test('refuses another user', async () => {
      const { users, seats } = await createBookingFixture(prisma)
      const { bookingId } = await hold(seats[0].id, users[0].id)

      expect(await inventory.markPaymentPending({ bookingId, userId: users[1].id })).toBe(false)
      expect((await seatOf(seats[0].id)).status).toBe('HELD')
    })

    test('a PAYMENT_PENDING seat is never taken by hold() after its original expiry passes', async () => {
      const { users, seats } = await createBookingFixture(prisma)
      const { bookingId } = await hold(seats[0].id, users[0].id)
      await inventory.markPaymentPending({ bookingId, userId: users[0].id })
      await expireHold(seats[0].id)

      await expect(hold(seats[0].id, users[1].id)).rejects.toThrow('no longer available')
      expect(await seatOf(seats[0].id)).toMatchObject({ status: 'PAYMENT_PENDING', holderId: users[0].id })
    })
  })

  describe('revertPayment', () => {
    async function pendingSeat() {
      const fixture = await createBookingFixture(prisma)
      const { bookingId } = await hold(fixture.seats[0].id, fixture.users[0].id)
      await attachPayment(bookingId)
      await inventory.markPaymentPending({ bookingId, userId: fixture.users[0].id })
      return { ...fixture, bookingId }
    }

    test('moves PAYMENT_PENDING back to HELD keeping the original expiry', async () => {
      const { users, seats, bookingId } = await pendingSeat()
      const before = await seatOf(seats[0].id)

      expect(await inventory.revertPayment({ bookingId, userId: users[0].id })).toBe('reverted')

      const after = await seatOf(seats[0].id)
      expect(after).toMatchObject({ status: 'HELD', holderId: users[0].id })
      expect(after.holdExpiresAt).toEqual(before.holdExpiresAt)
    })

    test('releases the seat and reports expired when the original hold ran out', async () => {
      const { users, seats, bookingId } = await pendingSeat()
      await expireHold(seats[0].id)

      expect(await inventory.revertPayment({ bookingId, userId: users[0].id })).toBe('expired')

      expect(await seatOf(seats[0].id)).toMatchObject({ status: 'AVAILABLE', holderId: null })
      expect(await prisma.booking.findUniqueOrThrow({ where: { id: bookingId } })).toMatchObject({
        status: 'EXPIRED',
        activeSeatId: null
      })
    })

    test('ignores another user', async () => {
      const { users, seats, bookingId } = await pendingSeat()

      expect(await inventory.revertPayment({ bookingId, userId: users[1].id })).toBe('ignored')
      expect((await seatOf(seats[0].id)).status).toBe('PAYMENT_PENDING')
    })

    test('ignores a seat a webhook already sold (RP-3)', async () => {
      const { users, seats, bookingId } = await pendingSeat()
      await prisma.seat.update({ where: { id: seats[0].id }, data: { status: 'SOLD' } })

      expect(await inventory.revertPayment({ bookingId, userId: users[0].id })).toBe('ignored')
      expect((await seatOf(seats[0].id)).status).toBe('SOLD')
    })

    test('ignores a payment that already succeeded', async () => {
      const { users, seats, bookingId } = await pendingSeat()
      await prisma.payment.update({ where: { bookingId }, data: { status: 'SUCCEEDED' } })

      expect(await inventory.revertPayment({ bookingId, userId: users[0].id })).toBe('ignored')
      expect((await seatOf(seats[0].id)).status).toBe('PAYMENT_PENDING')
    })
  })

  describe('bookings repository', () => {
    test('findForUser returns seat, flight, payment and the database clock for the owner only', async () => {
      const { users, seats, flight } = await createBookingFixture(prisma)
      const { bookingId } = await hold(seats[0].id, users[0].id)

      const details = await bookings.findForUser(bookingId, users[0].id)

      expect(details).toMatchObject({
        id: bookingId,
        seatLabel: seats[0].label,
        seatStatus: 'HELD',
        flightCode: flight.code,
        amountCents: flight.priceCents,
        status: 'PENDING',
        payment: null
      })
      expect(details!.dbNow.getTime()).toBeLessThan(details!.holdExpiresAt!.getTime())
      expect(await bookings.findForUser(bookingId, users[1].id)).toBeNull()
    })

    test('attachPayment keeps the first payment when called twice', async () => {
      const { users, seats } = await createBookingFixture(prisma)
      const { bookingId } = await hold(seats[0].id, users[0].id)

      await attachPayment(bookingId)
      await bookings.attachPayment({ bookingId, paymentIntentId: 'pi_other', idempotencyKey: 'other', amountCents: 1 })

      expect(await prisma.payment.count()).toBe(1)
      const details = await bookings.findForUser(bookingId, users[0].id)
      expect(details!.payment).toEqual({ paymentIntentId: `pi_${bookingId}`, status: 'REQUIRES_PAYMENT' })
    })
  })
})
