import Stripe from 'stripe'
import type {
  IPaymentGateway,
  PaymentEvent,
  PaymentIntentState
} from '@/src/booking/application/services/payment-gateway.interface'
import { InvalidWebhookSignatureError } from '@/src/booking/entities/errors/booking.errors'

// Only the slice of the SDK the adapter uses, so tests can pass a stub.
export type StripeClient = Pick<Stripe, 'paymentIntents' | 'webhooks'>

// Adapter: the only place in the app that talks to Stripe.
export class StripePaymentGateway implements IPaymentGateway {
  constructor(
    private readonly stripe: StripeClient,
    private readonly webhookSecret?: string
  ) {}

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

  async retrievePaymentIntent(paymentIntentId: string): Promise<{ clientSecret: string; state: PaymentIntentState }> {
    const intent = await this.stripe.paymentIntents.retrieve(paymentIntentId)
    if (!intent.client_secret) {
      throw new Error('Stripe returned a payment intent without a client secret')
    }
    const state: PaymentIntentState =
      intent.status === 'succeeded' ? 'succeeded' : intent.status === 'canceled' ? 'canceled' : 'open'
    return { clientSecret: intent.client_secret, state }
  }

  // Async verification works on every runtime (Node, Bun, edge); the sync one needs Node crypto.
  // `rawBody` must be the exact bytes Stripe signed: parsing JSON first breaks the signature.
  async parseWebhookEvent(rawBody: string, signature: string): Promise<PaymentEvent> {
    if (!this.webhookSecret) {
      throw new Error('STRIPE_WEBHOOK_SECRET is not configured')
    }

    let event: Stripe.Event
    try {
      event = await this.stripe.webhooks.constructEventAsync(rawBody, signature, this.webhookSecret)
    } catch (error) {
      throw new InvalidWebhookSignatureError(undefined, { cause: error })
    }

    if (event.type === 'payment_intent.succeeded') {
      return { id: event.id, type: event.type, kind: 'succeeded', paymentIntentId: event.data.object.id }
    }
    if (event.type === 'payment_intent.payment_failed') {
      return { id: event.id, type: event.type, kind: 'failed', paymentIntentId: event.data.object.id }
    }
    return { id: event.id, type: event.type, kind: 'ignored' }
  }
}

// Keeps the SDK import inside this folder: the composition root only sees the port.
export function createStripePaymentGateway(secretKey: string, webhookSecret?: string): StripePaymentGateway {
  return new StripePaymentGateway(new Stripe(secretKey), webhookSecret)
}
