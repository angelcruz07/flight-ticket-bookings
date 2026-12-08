import { redirect } from 'next/navigation'
import { bookingContainer } from '@/src/booking/di/container'
import { CheckoutForm } from './checkout-form'
import { CheckoutUnavailable } from './checkout-unavailable'

// Dynamic on purpose: it reads the session and creates or reuses the payment intent.
export async function CheckoutSection({ bookingId }: { bookingId: string }) {
  const result = await bookingContainer.getCheckoutController({ bookingId })

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') redirect('/auth/sign-in')
    if (result.code === 'PAYMENT_COMPLETED') redirect(`/checkout/${bookingId}/complete`)
    if (result.code === 'HOLD_EXPIRED' || result.code === 'BOOKING_NOT_FOUND' || result.code === 'INVALID_INPUT') {
      return <CheckoutUnavailable reason={result.code} />
    }
    if (result.code === 'PAYMENT_CANCELED') return <CheckoutUnavailable reason="PAYMENT_CANCELED" />
    throw new Error(`Unexpected checkout failure: ${result.code}`)
  }

  return <CheckoutForm checkout={result.data} />
}
