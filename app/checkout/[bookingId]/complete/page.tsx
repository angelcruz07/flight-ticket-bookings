import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { bookingContainer } from '@/src/booking/di/container'
import { BookingStatusPoller } from '../../_components/booking-status-poller'
import { CheckoutSkeleton } from '../../_components/checkout-skeleton'
import { CheckoutUnavailable } from '../../_components/checkout-unavailable'

export default function CheckoutCompletePage({ params }: PageProps<'/checkout/[bookingId]/complete'>) {
  return (
    <main>
      <Suspense fallback={<CheckoutSkeleton />}>
        <CompleteLoader params={params} />
      </Suspense>
    </main>
  )
}

async function CompleteLoader({ params }: { params: PageProps<'/checkout/[bookingId]/complete'>['params'] }) {
  const { bookingId } = await params
  const result = await bookingContainer.getBookingStatusController({ bookingId })

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') redirect('/auth/sign-in')
    return <CheckoutUnavailable reason="BOOKING_NOT_FOUND" />
  }
  return <BookingStatusPoller initial={result.data} />
}
