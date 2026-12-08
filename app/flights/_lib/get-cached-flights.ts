import { cacheLife, cacheTag } from 'next/cache'
import { flightsContainer } from '@/src/flights/di/container'

// The catalog holds no seat state, so it is safe to share across pages.
export async function getCachedFlights() {
  'use cache'
  cacheTag('flights')
  cacheLife('hours')

  return flightsContainer.listFlightsController()
}
