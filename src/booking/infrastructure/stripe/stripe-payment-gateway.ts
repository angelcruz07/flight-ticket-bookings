import type Stripe from 'stripe'
import type { IPaymentGateway } from '@/src/booking/application/services/payment-gateway.interface'

// Only the slice of the SDK the adapter uses, so tests can pass a stub.
export type StripeClient = Pick<Stripe, 'paymentIntents'>

// Adapter: the only place in the app that talks to Stripe.
export class StripePaymentGateway implements IPaymentGateway {
  constructor(private readonly stripe: StripeClient) {}

  async createPaymentIntent(input: Parameters<IPaymentGateway['createPaymentIntent']>[0]) {
    const intent = await this.stripe.paymentIntents.create(
      {
        amount: input.amountCents,
        currency: input.currency,
        automatic_payment_methods: { enabled: true },
        metadata: input.metadata
      },
      { idempotencyKey: input.idempotencyKey }
    )
    if (!intent.client_secret) {
      throw new Error('Stripe returned a payment intent without a client secret')
    }
    return { id: intent.id, clientSecret: intent.client_secret }
  }

  async getClientSecret(paymentIntentId: string): Promise<string> {
    const intent = await this.stripe.paymentIntents.retrieve(paymentIntentId)
    if (!intent.client_secret) {
      throw new Error('Stripe returned a payment intent without a client secret')
    }
    return intent.client_secret
  }
}
