import { describe, expect, test } from 'bun:test'
import { UnauthenticatedError } from '@/src/auth/entities/errors/auth.errors'
import { holdSeatUseCase } from '@/src/booking/application/use-cases/hold-seat.use-case'
import { startPaymentUseCase } from '@/src/booking/application/use-cases/start-payment.use-case'
import { HoldExpiredError, PassengerEmailRequiredError, SeatUnavailableError } from '@/src/booking/entities/errors/booking.errors'
import { FakeBookings, makeBooking } from '../../fakes/fake-bookings'
import { FakeCurrentUser } from '../../fakes/fake-current-user'
import { FakeSeatInventory, makeSeat } from '../../fakes/fake-seat-inventory'

const HOLD_SECONDS = 300

async function setup(userId: string | null = 'user-a') {
  const inventory = new FakeSeatInventory([makeSeat()])
  const holdAs = (id: string) => holdSeatUseCase(new FakeCurrentUser(id), inventory, { holdSeconds: HOLD_SECONDS })
  const hold = await holdAs('user-a')('seat-1')
  return {
    inventory,
    holdAs,
    hold,
    startPayment: startPaymentUseCase(new FakeCurrentUser(userId), inventory, new FakeBookings())
  }
}

describe('startPaymentUseCase', () => {
  test('moves an active hold to PAYMENT_PENDING', async () => {
    const { startPayment, hold, inventory } = await setup()

    await startPayment(hold.bookingId)

    expect(inventory.seat('seat-1').status).toBe('PAYMENT_PENDING')
  })

  test('is idempotent when the seat is already payment pending', async () => {
    const { startPayment, hold } = await setup()

    await startPayment(hold.bookingId)

    await expect(startPayment(hold.bookingId)).resolves.toBeUndefined()
  })

  test('rejects an expired hold', async () => {
    const { startPayment, hold, inventory } = await setup()
    inventory.advance(HOLD_SECONDS + 1)

    await expect(startPayment(hold.bookingId)).rejects.toBeInstanceOf(HoldExpiredError)
    expect(inventory.seat('seat-1').status).toBe('HELD')
  })

  test('rejects another user trying to pay for the hold', async () => {
    const { hold, inventory } = await setup()

    await expect(startPaymentUseCase(new FakeCurrentUser('user-b'), inventory, new FakeBookings())(hold.bookingId)).rejects.toBeInstanceOf(
      HoldExpiredError
    )
    expect(inventory.seat('seat-1').status).toBe('HELD')
  })

  test('rejects unauthenticated users', async () => {
    const { startPayment, hold, inventory } = await setup(null)

    await expect(startPayment(hold.bookingId)).rejects.toBeInstanceOf(UnauthenticatedError)
    expect(inventory.seat('seat-1').status).toBe('HELD')
  })

  test('a guest cannot pay until they leave an email', async () => {
    const inventory = new FakeSeatInventory([makeSeat()])
    const guest = new FakeCurrentUser('guest-1', true)
    const hold = await holdSeatUseCase(guest, inventory, { holdSeconds: HOLD_SECONDS })('seat-1')
    const bookings = new FakeBookings([makeBooking({ id: hold.bookingId, userId: 'guest-1' })])
    const startPayment = startPaymentUseCase(guest, inventory, bookings)

    await expect(startPayment(hold.bookingId)).rejects.toBeInstanceOf(PassengerEmailRequiredError)
    expect(inventory.seat('seat-1').status).toBe('HELD')
  })

  test('a guest with an email can start payment', async () => {
    const inventory = new FakeSeatInventory([makeSeat()])
    const guest = new FakeCurrentUser('guest-1', true)
    const hold = await holdSeatUseCase(guest, inventory, { holdSeconds: HOLD_SECONDS })('seat-1')
    const bookings = new FakeBookings([
      makeBooking({ id: hold.bookingId, userId: 'guest-1', passengerEmail: 'ada@example.com' })
    ])

    await startPaymentUseCase(guest, inventory, bookings)(hold.bookingId)

    expect(inventory.seat('seat-1').status).toBe('PAYMENT_PENDING')
  })

  test('a payment pending seat cannot be taken by another user after the hold time passes', async () => {
    const { startPayment, hold, inventory, holdAs } = await setup()
    await startPayment(hold.bookingId)
    inventory.advance(HOLD_SECONDS * 10)

    await expect(holdAs('user-b')('seat-1')).rejects.toBeInstanceOf(SeatUnavailableError)
    expect(inventory.seat('seat-1').holderId).toBe('user-a')
  })
})
