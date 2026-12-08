import { describe, expect, test } from 'bun:test'
import { UnauthenticatedError } from '@/src/auth/entities/errors/auth.errors'
import { getCheckoutUseCase } from '@/src/booking/application/use-cases/get-checkout.use-case'
import {
  BookingNotFoundError,
  HoldExpiredError,
  PaymentAlreadyCompletedError,
  PaymentCanceledError
} from '@/src/booking/entities/errors/booking.errors'
import { FakeBookings, makeBooking } from '../../fakes/fake-bookings'
import { FakeCurrentUser } from '../../fakes/fake-current-user'
import { FakePaymentGateway } from '../../fakes/fake-payment-gateway'

function setup(userId: string | null = 'user-a', bookings = [makeBooking()]) {
  const repository = new FakeBookings(bookings)
  const gateway = new FakePaymentGateway()
  return { repository, gateway, getCheckout: getCheckoutUseCase(new FakeCurrentUser(userId), repository, gateway) }
}

describe('getCheckoutUseCase', () => {
  test('rejects unauthenticated users without creating a payment intent', async () => {
    const { getCheckout, gateway } = setup(null)

    await expect(getCheckout('booking-1')).rejects.toBeInstanceOf(UnauthenticatedError)
    expect(gateway.created).toHaveLength(0)
  })

  test('hides bookings of other users', async () => {
    const { getCheckout } = setup('user-b')

    await expect(getCheckout('booking-1')).rejects.toBeInstanceOf(BookingNotFoundError)
  })

  test('rejects an expired hold', async () => {
    const dbNow = new Date('2027-01-01T10:00:00Z')
    const { getCheckout, gateway } = setup('user-a', [makeBooking({ dbNow, holdExpiresAt: new Date(dbNow.getTime() - 1000) })])

    await expect(getCheckout('booking-1')).rejects.toBeInstanceOf(HoldExpiredError)
    expect(gateway.created).toHaveLength(0)
  })

  test('rejects a booking that is no longer pending', async () => {
    const { getCheckout } = setup('user-a', [makeBooking({ status: 'EXPIRED' })])

    await expect(getCheckout('booking-1')).rejects.toBeInstanceOf(BookingNotFoundError)
  })

  test('creates the payment intent with the amount stored in the booking and an idempotency key', async () => {
    const { getCheckout, gateway, repository } = setup()

    const checkout = await getCheckout('booking-1')

    expect(gateway.created).toEqual([
      {
        amountCents: 12345,
        currency: 'usd',
        idempotencyKey: 'booking:booking-1',
        metadata: { bookingId: 'booking-1', seatId: 'seat-1', userId: 'user-a' }
      }
    ])
    expect(repository.attachCalls).toEqual([
      { bookingId: 'booking-1', paymentIntentId: 'pi_fake_1', idempotencyKey: 'booking:booking-1', amountCents: 12345 }
    ])
    expect(checkout.clientSecret).toBe('pi_fake_1_secret_fake')
    expect(checkout.amountCents).toBe(12345)
    expect(checkout.seatLabel).toBe('1A')
  })

  test('reuses the existing payment instead of creating a second intent', async () => {
    const { getCheckout, gateway } = setup()

    const first = await getCheckout('booking-1')
    const second = await getCheckout('booking-1')

    expect(gateway.created).toHaveLength(1)
    expect(second.clientSecret).toBe(first.clientSecret)
  })

  test('refuses a payment intent Stripe already collected', async () => {
    const { getCheckout, gateway } = setup('user-a', [
      makeBooking({ payment: { paymentIntentId: 'pi_done', status: 'REQUIRES_PAYMENT' } })
    ])
    gateway.states.set('pi_done', 'succeeded')

    await expect(getCheckout('booking-1')).rejects.toBeInstanceOf(PaymentAlreadyCompletedError)
    expect(gateway.created).toHaveLength(0)
  })

  test('refuses a canceled payment intent', async () => {
    const { getCheckout, gateway } = setup('user-a', [
      makeBooking({ payment: { paymentIntentId: 'pi_dead', status: 'REQUIRES_PAYMENT' } })
    ])
    gateway.states.set('pi_dead', 'canceled')

    await expect(getCheckout('booking-1')).rejects.toBeInstanceOf(PaymentCanceledError)
  })

  test('asks a guest for an email and does not ask a registered traveler', async () => {
    const guest = getCheckoutUseCase(new FakeCurrentUser('user-a', true), new FakeBookings([makeBooking()]), new FakePaymentGateway())
    await expect(guest('booking-1')).resolves.toMatchObject({ askForEmail: true, passengerEmail: null })

    const { getCheckout } = setup('user-a', [makeBooking({ passengerEmail: 'ada@example.com' })])
    await expect(getCheckout('booking-1')).resolves.toMatchObject({ askForEmail: false, passengerEmail: 'ada@example.com' })
  })

  test('still serves checkout while the seat is payment pending (page reload)', async () => {
    const { getCheckout } = setup('user-a', [makeBooking({ seatStatus: 'PAYMENT_PENDING', holdExpiresAt: new Date(0) })])

    await expect(getCheckout('booking-1')).resolves.toMatchObject({ bookingId: 'booking-1' })
  })
})
