import type { IBookingsRepository, SettleResult } from '@/src/booking/application/repositories/bookings.repository.interface'
import type { IPaymentGateway } from '@/src/booking/application/services/payment-gateway.interface'

export type IHandlePaymentWebhookUseCase = ReturnType<typeof handlePaymentWebhookUseCase>

export type WebhookOutcome = SettleResult | 'ignored'

// The signature is the only authentication: no user session exists here.
// Everything but a bad signature resolves to an outcome so the provider gets a
// 2xx and stops retrying.
export const handlePaymentWebhookUseCase =
  (
    gateway: IPaymentGateway,
    bookings: IBookingsRepository,
    // Settlement is idempotent. Delivery still runs on a replay so a mail
    // failure can be retried; the mailer claims the send and will not double-send.
    deliverTicket: (paymentIntentId: string) => Promise<void> = async () => {}
  ) =>
  async ({ rawBody, signature }: { rawBody: string; signature: string }): Promise<WebhookOutcome> => {
    const event = await gateway.parseWebhookEvent(rawBody, signature)
    if (event.kind === 'ignored' || !event.paymentIntentId) return 'ignored'

    const paymentIntentId = event.paymentIntentId
    const input = { eventId: event.id, eventType: event.type, paymentIntentId }
    const outcome = event.kind === 'succeeded' ? await bookings.settleSucceeded(input) : await bookings.settleFailed(input)

    if (outcome === 'seat-lost') {
      // Refunds are out of scope: surface it so it can be handled by hand.
      console.error(`Payment ${paymentIntentId} succeeded but its seat was no longer reserved for the buyer`)
    }

    if (event.kind === 'succeeded' && (outcome === 'settled' || outcome === 'duplicate')) {
      await deliverTicket(paymentIntentId)
    }
    return outcome
  }
