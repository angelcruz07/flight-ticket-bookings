import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import { PrismaBookingsRepository } from '@/src/booking/infrastructure/repositories/bookings.repository'
import { PrismaSeatInventoryRepository } from '@/src/booking/infrastructure/repositories/seat-inventory.repository'
import { createBookingFixture } from './helpers/booking-fixture'
import { createTestPrisma, hasTestDatabase, truncateAll } from './helpers/test-db'

describe.skipIf(!hasTestDatabase)('webhook settlement persistence', () => {
  const prisma = hasTestDatabase ? createTestPrisma() : (undefined as never)
  const inventory = new PrismaSeatInventoryRepository(prisma)
  const bookings = new PrismaBookingsRepository(prisma)

  beforeEach(async () => {
    await truncateAll(prisma)
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  // User 1 holds seat 1, has a payment and the seat is PAYMENT_PENDING.
  async function paymentInFlight() {
    const fixture = await createBookingFixture(prisma)
    const userId = fixture.users[0].id
    const { bookingId } = await inventory.hold({ seatId: fixture.seats[0].id, userId, holdSeconds: 300 })
    const paymentIntentId = `pi_${bookingId}`
    await bookings.attachPayment({ bookingId, paymentIntentId, idempotencyKey: `booking:${bookingId}`, amountCents: 12345 })
    await inventory.markPaymentPending({ bookingId, userId })
    return { ...fixture, userId, bookingId, paymentIntentId, seatId: fixture.seats[0].id }
  }
  const event = (id: string, paymentIntentId: string, type = 'payment_intent.succeeded') => ({
    eventId: id,
    eventType: type,
    paymentIntentId
  })

  test('succeeded sells the seat, confirms the booking and succeeds the payment', async () => {
    const { bookingId, paymentIntentId, seatId } = await paymentInFlight()

    expect(await bookings.settleSucceeded(event('evt_1', paymentIntentId))).toBe('settled')

    expect(await prisma.seat.findUniqueOrThrow({ where: { id: seatId } })).toMatchObject({ status: 'SOLD', holdExpiresAt: null })
    expect(await prisma.booking.findUniqueOrThrow({ where: { id: bookingId } })).toMatchObject({ status: 'CONFIRMED' })
    expect(await prisma.payment.findUniqueOrThrow({ where: { bookingId } })).toMatchObject({ status: 'SUCCEEDED' })
    expect(await prisma.webhookEvent.count()).toBe(1)
  })

  test('a replayed event is a duplicate and changes nothing', async () => {
    const { paymentIntentId, seatId } = await paymentInFlight()

    await bookings.settleSucceeded(event('evt_1', paymentIntentId))

    expect(await bookings.settleSucceeded(event('evt_1', paymentIntentId))).toBe('duplicate')
    expect(await prisma.seat.findUniqueOrThrow({ where: { id: seatId } })).toMatchObject({ status: 'SOLD' })
    expect(await prisma.booking.count({ where: { status: 'CONFIRMED' } })).toBe(1)
    expect(await prisma.webhookEvent.count()).toBe(1)
  })

  test('concurrent deliveries of one event settle exactly once', async () => {
    const { paymentIntentId } = await paymentInFlight()

    const results = await Promise.all(
      Array.from({ length: 8 }, () => bookings.settleSucceeded(event('evt_race', paymentIntentId)))
    )

    expect(results.filter((result) => result === 'settled')).toHaveLength(1)
    expect(results.filter((result) => result === 'duplicate')).toHaveLength(7)
    expect(await prisma.booking.count({ where: { status: 'CONFIRMED' } })).toBe(1)
  })

  test('succeeded after a revert (seat HELD again) still settles', async () => {
    const { userId, bookingId, paymentIntentId, seatId } = await paymentInFlight()
    await inventory.revertPayment({ bookingId, userId })

    expect(await bookings.settleSucceeded(event('evt_1', paymentIntentId))).toBe('settled')
    expect(await prisma.seat.findUniqueOrThrow({ where: { id: seatId } })).toMatchObject({ status: 'SOLD' })
  })

  test('succeeded for a seat that is no longer the buyer fails the booking (seat-lost)', async () => {
    const { bookingId, paymentIntentId, seatId } = await paymentInFlight()
    await prisma.seat.update({ where: { id: seatId }, data: { status: 'AVAILABLE', holderId: null, holdExpiresAt: null } })

    expect(await bookings.settleSucceeded(event('evt_1', paymentIntentId))).toBe('seat-lost')

    expect(await prisma.booking.findUniqueOrThrow({ where: { id: bookingId } })).toMatchObject({
      status: 'FAILED',
      activeSeatId: null
    })
  })

  test('failed releases the seat, fails the payment and booking, and frees activeSeatId', async () => {
    const { bookingId, paymentIntentId, seatId, users } = await paymentInFlight()

    expect(await bookings.settleFailed(event('evt_f', paymentIntentId, 'payment_intent.payment_failed'))).toBe('settled')

    expect(await prisma.seat.findUniqueOrThrow({ where: { id: seatId } })).toMatchObject({
      status: 'AVAILABLE',
      holderId: null,
      holdExpiresAt: null
    })
    expect(await prisma.booking.findUniqueOrThrow({ where: { id: bookingId } })).toMatchObject({
      status: 'FAILED',
      activeSeatId: null
    })
    expect(await prisma.payment.findUniqueOrThrow({ where: { bookingId } })).toMatchObject({ status: 'FAILED' })

    // The seat can be held again by someone else.
    const rehold = await inventory.hold({ seatId, userId: users[1].id, holdSeconds: 300 })
    expect(rehold.seatId).toBe(seatId)
  })

  test('failed does not touch a seat already sold', async () => {
    const { paymentIntentId, seatId } = await paymentInFlight()
    await bookings.settleSucceeded(event('evt_1', paymentIntentId))

    await bookings.settleFailed(event('evt_late', paymentIntentId, 'payment_intent.payment_failed'))

    expect(await prisma.seat.findUniqueOrThrow({ where: { id: seatId } })).toMatchObject({ status: 'SOLD' })
    expect(await prisma.booking.count({ where: { status: 'CONFIRMED' } })).toBe(1)
  })

  test('an unknown payment intent is reported and not recorded', async () => {
    await paymentInFlight()

    expect(await bookings.settleSucceeded(event('evt_x', 'pi_does_not_exist'))).toBe('unknown')
    expect(await prisma.webhookEvent.count()).toBe(0)
  })
})
