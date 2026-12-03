import type { IHandlePaymentWebhookUseCase } from '@/src/booking/application/use-cases/handle-payment-webhook.use-case'
import { InvalidWebhookSignatureError } from '@/src/booking/entities/errors/booking.errors'

export type WebhookResponse = { status: 200 | 400 | 500; body: string }

export type IPaymentWebhookController = ReturnType<typeof paymentWebhookController>

// Maps the outcome to the HTTP status the provider acts on: 2xx stops retries,
// 400 rejects forged calls, 500 asks for a retry.
export const paymentWebhookController =
  (handlePaymentWebhookUseCase: IHandlePaymentWebhookUseCase) =>
  async ({ rawBody, signature }: { rawBody: string; signature: string | null }): Promise<WebhookResponse> => {
    if (!signature) {
      return { status: 400, body: 'Missing signature' }
    }

    try {
      const outcome = await handlePaymentWebhookUseCase({ rawBody, signature })
      return { status: 200, body: outcome }
    } catch (error) {
      if (error instanceof InvalidWebhookSignatureError) {
        return { status: 400, body: 'Invalid signature' }
      }
      console.error('Payment webhook failed', error)
      return { status: 500, body: 'Webhook processing failed' }
    }
  }
