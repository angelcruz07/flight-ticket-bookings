// Port: the only door to the payment provider. Amounts are minor units (cents).
export interface IPaymentGateway {
  /**
   * Creates a payment intent. The same idempotency key always yields the same
   * intent, so retries never charge twice.
   */
  createPaymentIntent(input: {
    amountCents: number
    currency: string
    idempotencyKey: string
    metadata: { bookingId: string; seatId: string; userId: string }
  }): Promise<{ id: string; clientSecret: string }>

  getClientSecret(paymentIntentId: string): Promise<string>

  /**
   * Verifies the signature of a raw webhook body and normalizes the event.
   * @throws InvalidWebhookSignatureError when the signature does not match.
   */
  parseWebhookEvent(rawBody: string, signature: string): Promise<PaymentEvent>
}

export type PaymentEvent = {
  id: string
  // Provider event type, kept for the processed-events audit trail.
  type: string
  kind: 'succeeded' | 'failed' | 'ignored'
  paymentIntentId?: string
}
