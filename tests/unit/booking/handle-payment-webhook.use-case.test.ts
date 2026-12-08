import { describe, expect, test } from 'bun:test'
import { handlePaymentWebhookUseCase } from '@/src/booking/application/use-cases/handle-payment-webhook.use-case'
import { InvalidWebhookSignatureError } from '@/src/booking/entities/errors/booking.errors'
import type { PaymentEvent } from '@/src/booking/application/services/payment-gateway.interface'
import { FakeBookings, makeBooking } from '../../fakes/fake-bookings'
import { FakePaymentGateway } from '../../fakes/fake-payment-gateway'

const PI = 'pi_test_1'

function setup(
  overrides: Parameters<typeof makeBooking>[0] = {},
  deliverTicket: (paymentIntentId: string) => Promise<void> = async () => {}
) {
  const bookings = new FakeBookings([
    makeBooking({ seatStatus: 'PAYMENT_PENDING', payment: { paymentIntentId: PI, status: 'REQUIRES_PAYMENT' }, ...overrides })
  ])
  const handle = handlePaymentWebhookUseCase(new FakePaymentGateway(), bookings, deliverTicket)
  const send = (event: PaymentEvent, signature = 'valid') => handle({ rawBody: JSON.stringify(event), signature })
  return { bookings, send, booking: () => bookings.bookings[0] }
}

const succeeded = (id = 'evt_1'): PaymentEvent => ({ id, type: 'payment_intent.succeeded', kind: 'succeeded', paymentIntentId: PI })
const failed = (id = 'evt_2'): PaymentEvent => ({ id, type: 'payment_intent.payment_failed', kind: 'failed', paymentIntentId: PI })

describe('handlePaymentWebhookUseCase', () => {
  test('rejects an invalid signature without changing state', async () => {
    const { send, booking } = setup()

    await expect(send(succeeded(), 'forged')).rejects.toBeInstanceOf(InvalidWebhookSignatureError)
    expect(booking()).toMatchObject({ seatStatus: 'PAYMENT_PENDING', status: 'PENDING' })
  })

  test('payment succeeded sells the seat and confirms the booking', async () => {
    const { send, booking } = setup()

    expect(await send(succeeded())).toBe('settled')

    expect(booking()).toMatchObject({ seatStatus: 'SOLD', status: 'CONFIRMED' })
    expect(booking().payment?.status).toBe('SUCCEEDED')
  })

  test('payment failed releases the seat and fails the booking', async () => {
    const { send, booking } = setup()

    expect(await send(failed())).toBe('settled')

    expect(booking()).toMatchObject({ seatStatus: 'AVAILABLE', status: 'FAILED' })
    expect(booking().payment?.status).toBe('FAILED')
  })

  test('a replayed event id is a no-op', async () => {
    const { send, booking } = setup()

    await send(succeeded('evt_replay'))
    expect(await send(succeeded('evt_replay'))).toBe('duplicate')

    expect(booking()).toMatchObject({ seatStatus: 'SOLD', status: 'CONFIRMED' })
  })

  test('unknown event types are ignored', async () => {
    const { send, booking } = setup()

    const result = await send({ id: 'evt_3', type: 'charge.updated', kind: 'ignored' })

    expect(result).toBe('ignored')
    expect(booking()).toMatchObject({ seatStatus: 'PAYMENT_PENDING', status: 'PENDING' })
  })

  test('an event for an unknown payment intent is acknowledged without changes', async () => {
    const { send, booking } = setup()

    expect(await send({ ...succeeded('evt_4'), paymentIntentId: 'pi_other' })).toBe('unknown')
    expect(booking().status).toBe('PENDING')
  })

  test('succeeded after a revert (seat HELD again) still settles', async () => {
    const { send, booking } = setup({ seatStatus: 'HELD' })

    expect(await send(succeeded())).toBe('settled')
    expect(booking()).toMatchObject({ seatStatus: 'SOLD', status: 'CONFIRMED' })
  })

  test('a succeeded payment asks for the boarding pass, including a replay', async () => {
    const sent: string[] = []
    const { send } = setup({}, async (paymentIntentId) => {
      sent.push(paymentIntentId)
    })

    await send(succeeded('evt_mail'))
    expect(await send(succeeded('evt_mail'))).toBe('duplicate')
    expect(sent).toEqual([PI, PI])
  })

  test('a failed payment does not send a boarding pass', async () => {
    const sent: string[] = []
    const { send } = setup({}, async (paymentIntentId) => {
      sent.push(paymentIntentId)
    })

    await send(failed())
    expect(sent).toEqual([])
  })

  test('a mail failure bubbles so the provider retries', async () => {
    const { send } = setup({}, async () => {
      throw new Error('smtp down')
    })

    await expect(send(succeeded())).rejects.toThrow('smtp down')
  })

  test('a paid seat that is no longer ours fails the booking, logs, and does not throw', async () => {
    const { send, booking } = setup({ seatStatus: 'AVAILABLE' })
    const original = console.error
    const logged: unknown[][] = []
    console.error = (...args: unknown[]) => void logged.push(args)

    try {
      expect(await send(succeeded())).toBe('seat-lost')
    } finally {
      console.error = original
    }

    expect(booking().status).toBe('FAILED')
    expect(logged).toHaveLength(1)
  })
})
