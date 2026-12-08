import { describe, expect, test } from 'bun:test'
import { UnauthenticatedError } from '@/src/auth/entities/errors/auth.errors'
import { holdSeatUseCase } from '@/src/booking/application/use-cases/hold-seat.use-case'
import { revertPaymentUseCase } from '@/src/booking/application/use-cases/revert-payment.use-case'
import { startPaymentUseCase } from '@/src/booking/application/use-cases/start-payment.use-case'
import { HoldExpiredError } from '@/src/booking/entities/errors/booking.errors'
import { FakeBookings } from '../../fakes/fake-bookings'
import { FakeCurrentUser } from '../../fakes/fake-current-user'
import { FakeSeatInventory, makeSeat } from '../../fakes/fake-seat-inventory'

const HOLD_SECONDS = 300

// User A holds seat-1 and starts paying, so the seat is PAYMENT_PENDING.
async function setup(userId: string | null = 'user-a') {
  const inventory = new FakeSeatInventory([makeSeat()])
  const owner = new FakeCurrentUser('user-a')
  const hold = await holdSeatUseCase(owner, inventory, { holdSeconds: HOLD_SECONDS })('seat-1')
  const bookings = new FakeBookings()
  await startPaymentUseCase(owner, inventory, bookings)(hold.bookingId)
  return {
    inventory,
    hold,
    revertPayment: revertPaymentUseCase(new FakeCurrentUser(userId), inventory),
    startPayment: startPaymentUseCase(owner, inventory, bookings)
  }
}

describe('revertPaymentUseCase', () => {
  test('RP-1 holder reverts PAYMENT_PENDING to HELD keeping the original expiry', async () => {
    const { revertPayment, hold, inventory } = await setup()
    inventory.advance(60)

    const reverted = await revertPayment(hold.bookingId)

    expect(reverted).toBe(true)
    const seat = inventory.seat('seat-1')
    expect(seat.status).toBe('HELD')
    expect(seat.holderId).toBe('user-a')
    expect(seat.holdExpiresAt).toEqual(hold.holdExpiresAt)
  })

  test('RP-2 another user cannot revert', async () => {
    const { revertPayment, hold, inventory } = await setup('user-b')

    expect(await revertPayment(hold.bookingId)).toBe(false)
    expect(inventory.seat('seat-1').status).toBe('PAYMENT_PENDING')
  })

  test('RP-3 a SOLD seat is left untouched and returns false', async () => {
    const { revertPayment, hold, inventory } = await setup()
    inventory.seat('seat-1').status = 'SOLD'

    expect(await revertPayment(hold.bookingId)).toBe(false)
    expect(inventory.seat('seat-1').status).toBe('SOLD')
  })

  test('RP-4 an AVAILABLE seat is left untouched and returns false', async () => {
    const { revertPayment, hold, inventory } = await setup()
    const seat = inventory.seat('seat-1')
    seat.status = 'AVAILABLE'
    seat.holderId = null

    expect(await revertPayment(hold.bookingId)).toBe(false)
    expect(inventory.seat('seat-1').status).toBe('AVAILABLE')
  })

  test('RP-5 unauthenticated users are rejected without changes', async () => {
    const { revertPayment, hold, inventory } = await setup(null)

    await expect(revertPayment(hold.bookingId)).rejects.toBeInstanceOf(UnauthenticatedError)
    expect(inventory.seat('seat-1').status).toBe('PAYMENT_PENDING')
  })

  test('RP-6 after a revert, payment can start again', async () => {
    const { revertPayment, startPayment, hold, inventory } = await setup()

    await revertPayment(hold.bookingId)
    await startPayment(hold.bookingId)

    expect(inventory.seat('seat-1').status).toBe('PAYMENT_PENDING')
  })

  test('RP-7 an already expired original hold fails with HoldExpiredError and releases the seat', async () => {
    const { revertPayment, hold, inventory } = await setup()
    inventory.advance(HOLD_SECONDS + 1)

    await expect(revertPayment(hold.bookingId)).rejects.toBeInstanceOf(HoldExpiredError)
    expect(inventory.seat('seat-1').status).toBe('AVAILABLE')
  })

  test('RP-8 repeated reverts never extend the hold', async () => {
    const { revertPayment, startPayment, hold, inventory } = await setup()

    for (let i = 0; i < 3; i++) {
      inventory.advance(60)
      await revertPayment(hold.bookingId)
      await startPayment(hold.bookingId)
    }

    expect(inventory.seat('seat-1').holdExpiresAt).toEqual(hold.holdExpiresAt)
  })
})
