import type { Metadata } from 'next'
import { Suspense } from 'react'
import { FlightList } from './_components/flight-list'
import { FlightListSkeleton } from './_components/flight-list-skeleton'

export const metadata: Metadata = {
  title: 'Flights | Night Departures',
  description: 'Browse departures and pick your seat.'
}

export default function FlightsPage() {
  return (
    <main>
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-slate-500">Departure board</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight text-white sm:text-5xl">Where to next?</h1>
      <p className="mt-4 max-w-xl text-slate-400">Pick a departure, choose your seat and hold it while you check out.</p>
      <div className="mt-10">
        <Suspense fallback={<FlightListSkeleton />}>
          <FlightList />
        </Suspense>
      </div>
    </main>
  )
}
