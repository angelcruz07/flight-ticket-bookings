import { Suspense } from 'react'
import { CheckoutSection } from '../_components/checkout-section'
import { CheckoutSkeleton } from '../_components/checkout-skeleton'

export default function CheckoutPage({ params }: PageProps<'/checkout/[bookingId]'>) {
  // params and the session are runtime data, so everything dynamic sits behind Suspense.
  return (
    <main>
      <Suspense fallback={<CheckoutSkeleton />}>
        <CheckoutLoader params={params} />
      </Suspense>
    </main>
  )
}

async function CheckoutLoader({ params }: { params: PageProps<'/checkout/[bookingId]'>['params'] }) {
  const { bookingId } = await params
  return <CheckoutSection bookingId={bookingId} />
}
