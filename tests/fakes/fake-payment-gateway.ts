import { InvalidWebhookSignatureError } from '@/src/booking/entities/errors/booking.errors'
import type { IPaymentGateway, PaymentEvent, PaymentIntentState } from '@/src/booking/application/services/payment-gateway.interface'

type CreateInput = Parameters<IPaymentGateway['createPaymentIntent']>[0]

// Mimics the provider's idempotency: the same key returns the same intent.
export class FakePaymentGateway implements IPaymentGateway {
  readonly created: CreateInput[] = []
  readonly states = new Map<string, PaymentIntentState>()
  private readonly intents = new Map<string, { id: string; clientSecret: string }>()

  async createPaymentIntent(input: CreateInput): Promise<{ id: string; clientSecret: string }> {
    this.created.push(input)
    const existing = this.intents.get(input.idempotencyKey)
    if (existing) return existing
    const id = `pi_fake_${this.intents.size + 1}`
    const intent = { id, clientSecret: `${id}_secret_fake` }
    this.intents.set(input.idempotencyKey, intent)
    return intent
  }

  async retrievePaymentIntent(paymentIntentId: string): Promise<{ clientSecret: string; state: PaymentIntentState }> {
    return { clientSecret: `${paymentIntentId}_secret_fake`, state: this.states.get(paymentIntentId) ?? 'open' }
  }

  // The fake signature is the literal 'valid'; the body is a JSON PaymentEvent.
  async parseWebhookEvent(rawBody: string, signature: string): Promise<PaymentEvent> {
    if (signature !== 'valid') throw new InvalidWebhookSignatureError()
    return JSON.parse(rawBody) as PaymentEvent
  }
}
