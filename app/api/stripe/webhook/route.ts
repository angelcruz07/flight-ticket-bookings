import { bookingContainer } from '@/src/booking/di/container'

// Stripe signs the exact bytes it sends, so the body must be read as raw text.
// This route is intentionally outside the proxy matcher: Stripe has no session,
// the signature is the authentication.
export async function POST(request: Request) {
  const rawBody = await request.text()
  const { status, body } = await bookingContainer.paymentWebhookController({
    rawBody,
    signature: request.headers.get('stripe-signature')
  })
  return new Response(body, { status })
}
