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
}
