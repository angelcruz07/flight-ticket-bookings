import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { FlightNotFoundError } from '@/src/flights/entities/errors/flight.errors'
import { InputParseError } from '@/src/shared/entities/errors/common.errors'
import { FlightHeader } from '../_components/flight-header'
import { getCachedFlight } from '../_lib/get-cached-flight'

export default function FlightPage({ params }: PageProps<'/flights/[flightId]'>) {
  // params are runtime data, so they are read inside a Suspense boundary.
  return (
    <main>
      <Suspense fallback={<FlightDetailSkeleton />}>
        <FlightDetail params={params} />
      </Suspense>
    </main>
  )
}

async function FlightDetail({ params }: { params: PageProps<'/flights/[flightId]'>['params'] }) {
  const { flightId } = await params

  let flight
  try {
    flight = await getCachedFlight(flightId)
  } catch (error) {
    if (error instanceof FlightNotFoundError || error instanceof InputParseError) notFound()
    throw error
  }

  return (
    <div className="grid gap-6">
      <FlightHeader flight={flight} />
      <section aria-label="Seat map" className="glass-panel rounded-3xl p-8 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-slate-500">Seat map</p>
        <p className="mt-3 text-slate-400">Seat selection opens soon. Pick your seat here once it is available.</p>
      </section>
    </div>
  )
}

function FlightDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading flight" className="grid gap-6">
      <div className="glass-panel h-[260px] animate-pulse rounded-3xl" />
      <div className="glass-panel h-[120px] animate-pulse rounded-3xl" />
    </div>
  )
}
