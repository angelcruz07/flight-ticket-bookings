import { cacheLife, cacheTag } from 'next/cache'
import { flightsContainer } from '@/src/flights/di/container'
import { FlightCard } from './flight-card'
import { FlightSnapshotWriter } from './flight-snapshot-writer'

export async function FlightList() {
  'use cache'
  cacheTag('flights')
  cacheLife('hours')

  // The catalog holds no seat state, so it is safe to cache.
  const flights = await flightsContainer.listFlightsController()

  if (flights.length === 0) {
    return (
      <p className="glass-panel rounded-2xl p-8 text-center text-slate-400">
        No departures are scheduled right now. Check back soon.
      </p>
    )
  }

  return (
    <>
      <FlightSnapshotWriter flights={flights} />
      <ul className="grid gap-4">
        {flights.map((flight) => (
          <li key={flight.id}>
            <FlightCard flight={flight} />
          </li>
        ))}
      </ul>
    </>
  )
}
