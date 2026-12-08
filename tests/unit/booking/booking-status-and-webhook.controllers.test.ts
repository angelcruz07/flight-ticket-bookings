import { describe, expect, test } from 'bun:test'
import { getBookingStatusUseCase } from '@/src/booking/application/use-cases/get-booking-status.use-case'
import { handlePaymentWebhookUseCase } from '@/src/booking/application/use-cases/handle-payment-webhook.use-case'
import type { IBookingsRepository } from '@/src/booking/application/repositories/bookings.repository.interface'
import type { PaymentEvent } from '@/src/booking/application/services/payment-gateway.interface'
import { getBookingStatusController } from '@/src/booking/interface-adapters/controllers/get-booking-status.controller'
import { paymentWebhookController } from '@/src/booking/interface-adapters/controllers/payment-webhook.controller'
import { FakeBookings, makeBooking } from '../../fakes/fake-bookings'
import { FakeCurrentUser } from '../../fakes/fake-current-user'
import { FakePaymentGateway } from '../../fakes/fake-payment-gateway'

const BOOKING_ID = 'cmpa1b2c3d4e5f6g7h8i9j0k1'

describe('getBookingStatusController', () => {
  const setup = (userId: string | null) =>
    getBookingStatusController(
      getBookingStatusUseCase(
        new FakeCurrentUser(userId),
        new FakeBookings([makeBooking({ id: BOOKING_ID, status: 'CONFIRMED', seatLabel: '3C', flightCode: 'FB100' })])
      )
    )

  test('returns the status of the owner booking', async () => {
    expect(await setup('user-a')({ bookingId: BOOKING_ID })).toEqual({
      ok: true,
      data: {
        bookingId: BOOKING_ID,
        status: 'CONFIRMED',
        seatLabel: '3C',
        flightCode: 'FB100',
        ticketEmailed: false,
        needsEmail: false
      }
    })
  })

  test('asks a guest who has not left an email', async () => {
    const controller = getBookingStatusController(
      getBookingStatusUseCase(
        new FakeCurrentUser('user-a', true),
        new FakeBookings([makeBooking({ id: BOOKING_ID, status: 'CONFIRMED' })])
      )
    )

    const result = await controller({ bookingId: BOOKING_ID })
    expect(result.ok && result.data.needsEmail).toBe(true)
  })

  test('reports when the boarding pass email was sent', async () => {
    const controller = getBookingStatusController(
      getBookingStatusUseCase(
        new FakeCurrentUser('user-a'),
        new FakeBookings([
          makeBooking({
            id: BOOKING_ID,
            status: 'CONFIRMED',
            ticketSentAt: new Date('2027-03-01T00:00:00Z')
          })
        ])
      )
    )

    const result = await controller({ bookingId: BOOKING_ID })
    expect(result.ok && result.data.ticketEmailed).toBe(true)
  })

  test('hides bookings of other users, rejects anonymous and malformed input', async () => {
    expect(await setup('user-b')({ bookingId: BOOKING_ID })).toEqual({ ok: false, code: 'BOOKING_NOT_FOUND' })
    expect(await setup(null)({ bookingId: BOOKING_ID })).toEqual({ ok: false, code: 'UNAUTHENTICATED' })
    expect(await setup('user-a')({ bookingId: 'x' })).toEqual({ ok: false, code: 'INVALID_INPUT' })
  })
})

describe('paymentWebhookController', () => {
  const event: PaymentEvent = { id: 'evt_1', type: 'payment_intent.succeeded', kind: 'succeeded', paymentIntentId: 'pi_1' }
  const setup = (bookings: IBookingsRepository = new FakeBookings()) =>
    paymentWebhookController(handlePaymentWebhookUseCase(new FakePaymentGateway(), bookings))
  const request = (signature: string | null, payload: PaymentEvent = event) => ({ rawBody: JSON.stringify(payload), signature })

  test('answers 400 to a bad signature', async () => {
    expect((await setup()(request('forged'))).status).toBe(400)
  })

  test('answers 400 when the signature header is missing', async () => {
    expect((await setup()(request(null))).status).toBe(400)
  })

  test('answers 200 to settled, duplicate, unknown and ignored events', async () => {
    const bookings = new FakeBookings([
      makeBooking({ seatStatus: 'PAYMENT_PENDING', payment: { paymentIntentId: 'pi_1', status: 'REQUIRES_PAYMENT' } })
    ])
    const controller = setup(bookings)

    expect((await controller(request('valid'))).status).toBe(200)
    expect((await controller(request('valid'))).status).toBe(200)
    expect((await controller(request('valid', { ...event, id: 'evt_2', paymentIntentId: 'pi_missing' }))).status).toBe(200)
    expect((await controller(request('valid', { id: 'evt_3', type: 'charge.updated', kind: 'ignored' }))).status).toBe(200)
    expect(bookings.bookings[0].status).toBe('CONFIRMED')
  })

  test('answers 500 on unexpected failures so the provider retries', async () => {
    const broken = new FakeBookings()
    broken.settleSucceeded = async () => {
      throw new Error('database down')
    }
    const original = console.error
    console.error = () => {}
    try {
      expect((await setup(broken)(request('valid'))).status).toBe(500)
    } finally {
      console.error = original
    }
  })
})
