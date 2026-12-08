import { describe, expect, test } from 'bun:test'
import Stripe from 'stripe'
import { InvalidWebhookSignatureError } from '@/src/booking/entities/errors/booking.errors'
import {
  StripePaymentGateway,
  type StripeClient
} from '@/src/booking/infrastructure/stripe/stripe-payment-gateway'

type Call = { params: Record<string, unknown>; options: Record<string, unknown> }

function stubClient(clientSecret: string | null = 'pi_1_secret_abc') {
  const created: Call[] = []
  const retrieved: string[] = []
  const client = {
    paymentIntents: {
      create: async (params: Record<string, unknown>, options: Record<string, unknown>) => {
        created.push({ params, options })
        return { id: 'pi_1', client_secret: clientSecret }
      },
      retrieve: async (id: string) => {
        retrieved.push(id)
        return { id, client_secret: clientSecret, status: 'requires_payment_method' }
      }
    }
  } as unknown as StripeClient
  return { client, created, retrieved }
}

const input = {
  amountCents: 12345,
  currency: 'usd',
  idempotencyKey: 'booking:b1',
  metadata: { bookingId: 'b1', seatId: 's1', userId: 'u1' }
}

describe('StripePaymentGateway', () => {
  test('passes amount, currency, metadata and the idempotency key to Stripe', async () => {
    const { client, created } = stubClient()

    const intent = await new StripePaymentGateway(client).createPaymentIntent(input)

    expect(intent).toEqual({ id: 'pi_1', clientSecret: 'pi_1_secret_abc' })
    expect(created).toHaveLength(1)
    expect(created[0].params).toMatchObject({
      amount: 12345,
      currency: 'usd',
      metadata: { bookingId: 'b1', seatId: 's1', userId: 'u1' },
      automatic_payment_methods: { enabled: true }
    })
    expect(created[0].options).toEqual({ idempotencyKey: 'booking:b1' })
  })

  test('fails loudly when Stripe returns no client secret', async () => {
    const { client } = stubClient(null)

    await expect(new StripePaymentGateway(client).createPaymentIntent(input)).rejects.toThrow('client secret')
  })

  test('reads an open intent as payable', async () => {
    const { client, retrieved } = stubClient()

    expect(await new StripePaymentGateway(client).retrievePaymentIntent('pi_1')).toEqual({
      clientSecret: 'pi_1_secret_abc',
      state: 'open'
    })
    expect(retrieved).toEqual(['pi_1'])
  })

  test('marks succeeded and canceled intents as terminal', async () => {
    const succeeded = stubClient()
    succeeded.client.paymentIntents.retrieve = async (id: string) => {
      succeeded.retrieved.push(id)
      return { id, client_secret: 'pi_1_secret_abc', status: 'succeeded' }
    }
    const canceled = stubClient()
    canceled.client.paymentIntents.retrieve = async (id: string) => {
      canceled.retrieved.push(id)
      return { id, client_secret: 'pi_1_secret_abc', status: 'canceled' }
    }

    expect(await new StripePaymentGateway(succeeded.client).retrievePaymentIntent('pi_1')).toMatchObject({
      state: 'succeeded'
    })
    expect(await new StripePaymentGateway(canceled.client).retrievePaymentIntent('pi_1')).toMatchObject({
      state: 'canceled'
    })
  })
})

describe('StripePaymentGateway.parseWebhookEvent', () => {
  const secret = 'whsec_unit_test_secret'
  const stripe = new Stripe('sk_test_unit_test_placeholder')
  const gateway = new StripePaymentGateway(stripe, secret)

  const body = (type: string, id = 'evt_1') =>
    JSON.stringify({ id, object: 'event', type, data: { object: { id: 'pi_123', object: 'payment_intent' } } })
  const sign = (payload: string, withSecret = secret) => stripe.webhooks.generateTestHeaderStringAsync({ payload, secret: withSecret })

  test('maps payment_intent.succeeded', async () => {
    const payload = body('payment_intent.succeeded')

    expect(await gateway.parseWebhookEvent(payload, await sign(payload))).toEqual({
      id: 'evt_1',
      type: 'payment_intent.succeeded',
      kind: 'succeeded',
      paymentIntentId: 'pi_123'
    })
  })

  test('maps payment_intent.payment_failed', async () => {
    const payload = body('payment_intent.payment_failed', 'evt_2')

    expect(await gateway.parseWebhookEvent(payload, await sign(payload))).toMatchObject({
      kind: 'failed',
      paymentIntentId: 'pi_123'
    })
  })

  test('ignores other event types', async () => {
    const payload = body('charge.updated', 'evt_3')

    expect(await gateway.parseWebhookEvent(payload, await sign(payload))).toEqual({
      id: 'evt_3',
      type: 'charge.updated',
      kind: 'ignored'
    })
  })

  test('rejects a tampered body', async () => {
    const payload = body('payment_intent.succeeded')
    const header = await sign(payload)

    await expect(gateway.parseWebhookEvent(payload.replace('pi_123', 'pi_999'), header)).rejects.toBeInstanceOf(
      InvalidWebhookSignatureError
    )
  })

  test('rejects a signature made with another secret', async () => {
    const payload = body('payment_intent.succeeded')

    await expect(gateway.parseWebhookEvent(payload, await sign(payload, 'whsec_other'))).rejects.toBeInstanceOf(
      InvalidWebhookSignatureError
    )
  })

  test('rejects a missing signature header', async () => {
    await expect(gateway.parseWebhookEvent(body('payment_intent.succeeded'), '')).rejects.toBeInstanceOf(
      InvalidWebhookSignatureError
    )
  })

  test('fails as a server error when the webhook secret is not configured', async () => {
    const payload = body('payment_intent.succeeded')

    await expect(new StripePaymentGateway(stripe).parseWebhookEvent(payload, await sign(payload))).rejects.toThrow(
      'STRIPE_WEBHOOK_SECRET'
    )
  })
})
