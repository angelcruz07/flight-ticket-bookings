import { describe, expect, test } from 'bun:test'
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
        return { id, client_secret: clientSecret }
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

  test('reads the client secret of an existing intent', async () => {
    const { client, retrieved } = stubClient()

    expect(await new StripePaymentGateway(client).getClientSecret('pi_1')).toBe('pi_1_secret_abc')
    expect(retrieved).toEqual(['pi_1'])
  })
})
