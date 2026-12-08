import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { FlightNotFoundError } from '@/src/flights/entities/errors/flight.errors'
import { InputParseError } from '@/src/shared/entities/errors/common.errors'
import { FlightHeader } from '../_components/flight-header'
import { SeatMapSection } from '../_components/seat-map-section'
import { SeatMapSkeleton } from '../_components/seat-map-skeleton'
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
  // Request-time only. On a cache miss the Postgres driver may open a new connection, and its
  // SCRAM handshake calls crypto.getRandomValues(), which Cache Components rejects while prerendering.
  await connection()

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
      <Suspense fallback={<SeatMapSkeleton />}>
        <SeatMapSection flight={flight} />
      </Suspense>
    </div>
  )
}

function FlightDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando el vuelo" className="grid gap-6">
      <div className="glass-panel h-[260px] animate-pulse rounded-3xl" />
      <div className="glass-panel h-[120px] animate-pulse rounded-3xl" />
    </div>
  )
}
