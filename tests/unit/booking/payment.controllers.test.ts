import { describe, expect, test } from 'bun:test'
import { getCheckoutUseCase } from '@/src/booking/application/use-cases/get-checkout.use-case'
import { revertPaymentUseCase } from '@/src/booking/application/use-cases/revert-payment.use-case'
import { startPaymentUseCase } from '@/src/booking/application/use-cases/start-payment.use-case'
import { getCheckoutController } from '@/src/booking/interface-adapters/controllers/get-checkout.controller'
import { revertPaymentController } from '@/src/booking/interface-adapters/controllers/revert-payment.controller'
import { startPaymentController } from '@/src/booking/interface-adapters/controllers/start-payment.controller'
import { FakeBookings, makeBooking } from '../../fakes/fake-bookings'
import { FakeCurrentUser } from '../../fakes/fake-current-user'
import { FakePaymentGateway } from '../../fakes/fake-payment-gateway'
import { FakeSeatInventory, makeSeat } from '../../fakes/fake-seat-inventory'

const BOOKING_ID = 'cmpa1b2c3d4e5f6g7h8i9j0k1'

function setup(userId: string | null = 'user-a') {
  const user = new FakeCurrentUser(userId)
  const inventory = new FakeSeatInventory([makeSeat({ status: 'HELD', holderId: 'user-a', holdExpiresAt: new Date('2027-01-01T10:05:00Z') })])
  inventory.bookings.push({ id: BOOKING_ID, userId: 'user-a', seatId: 'seat-1', status: 'PENDING' })
  const bookings = new FakeBookings([makeBooking({ id: BOOKING_ID })])
  return {
    inventory,
    getCheckout: getCheckoutController(getCheckoutUseCase(user, bookings, new FakePaymentGateway())),
    startPayment: startPaymentController(startPaymentUseCase(user, inventory, bookings)),
    revertPayment: revertPaymentController(revertPaymentUseCase(user, inventory))
  }
}

describe('payment controllers', () => {
  test('getCheckout returns a plain DTO with ISO dates', async () => {
    const { getCheckout } = setup()

    const result = await getCheckout({ bookingId: BOOKING_ID })

    expect(result).toEqual({
      ok: true,
      data: {
        bookingId: BOOKING_ID,
        clientSecret: 'pi_fake_1_secret_fake',
        amountCents: 12345,
        currency: 'usd',
        seatLabel: '1A',
        flightCode: 'FB100',
        origin: 'MEX',
        destination: 'CUN',
        holdExpiresAt: '2027-01-01T10:05:00.000Z',
        serverNow: '2027-01-01T10:00:00.000Z',
        seatStatus: 'HELD',
        passengerEmail: null,
        askForEmail: false
      }
    })
  })

  test('rejects malformed ids without touching the use case', async () => {
    const { getCheckout, startPayment, revertPayment } = setup()

    expect(await getCheckout({ bookingId: 'nope' })).toEqual({ ok: false, code: 'INVALID_INPUT' })
    expect(await startPayment({ bookingId: '' })).toEqual({ ok: false, code: 'INVALID_INPUT' })
    expect(await revertPayment({})).toEqual({ ok: false, code: 'INVALID_INPUT' })
  })

  test('maps domain errors to result codes', async () => {
    const unauthenticated = setup(null)
    expect(await unauthenticated.getCheckout({ bookingId: BOOKING_ID })).toEqual({ ok: false, code: 'UNAUTHENTICATED' })

    const other = setup('user-b')
    expect(await other.getCheckout({ bookingId: BOOKING_ID })).toEqual({ ok: false, code: 'BOOKING_NOT_FOUND' })
    expect(await other.startPayment({ bookingId: BOOKING_ID })).toEqual({ ok: false, code: 'HOLD_EXPIRED' })
  })

  test('startPayment then revertPayment report their outcome', async () => {
    const { startPayment, revertPayment, inventory } = setup()

    expect(await startPayment({ bookingId: BOOKING_ID })).toEqual({ ok: true, data: null })
    expect(inventory.seat('seat-1').status).toBe('PAYMENT_PENDING')
    expect(await revertPayment({ bookingId: BOOKING_ID })).toEqual({ ok: true, data: { reverted: true } })
    expect(await revertPayment({ bookingId: BOOKING_ID })).toEqual({ ok: true, data: { reverted: false } })
  })

  test('revertPayment on an expired original hold reports HOLD_EXPIRED', async () => {
    const { startPayment, revertPayment, inventory } = setup()
    await startPayment({ bookingId: BOOKING_ID })
    inventory.advance(3600)

    expect(await revertPayment({ bookingId: BOOKING_ID })).toEqual({ ok: false, code: 'HOLD_EXPIRED' })
  })
})
