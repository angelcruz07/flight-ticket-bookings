import type { IBookingsRepository, SettleResult } from '@/src/booking/application/repositories/bookings.repository.interface'
import type { IPaymentGateway } from '@/src/booking/application/services/payment-gateway.interface'

export type IHandlePaymentWebhookUseCase = ReturnType<typeof handlePaymentWebhookUseCase>

export type WebhookOutcome = SettleResult | 'ignored'

// The signature is the only authentication: no user session exists here.
// Everything but a bad signature resolves to an outcome so the provider gets a
// 2xx and stops retrying.
export const handlePaymentWebhookUseCase =
  (gateway: IPaymentGateway, bookings: IBookingsRepository) =>
  async ({ rawBody, signature }: { rawBody: string; signature: string }): Promise<WebhookOutcome> => {
    const event = await gateway.parseWebhookEvent(rawBody, signature)
    if (event.kind === 'ignored' || !event.paymentIntentId) return 'ignored'

    const input = { eventId: event.id, eventType: event.type, paymentIntentId: event.paymentIntentId }
    const outcome = event.kind === 'succeeded' ? await bookings.settleSucceeded(input) : await bookings.settleFailed(input)

    if (outcome === 'seat-lost') {
      // Refunds are out of scope: surface it so it can be handled by hand.
      console.error(`Payment ${event.paymentIntentId} succeeded but its seat was no longer reserved for the buyer`)
    }
    return outcome
  }
