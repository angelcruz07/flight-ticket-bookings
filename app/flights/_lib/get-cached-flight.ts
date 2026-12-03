import { cacheLife, cacheTag } from 'next/cache'
import { flightsContainer } from '@/src/flights/di/container'

// Not-found is thrown (never returned) so missing ids are not stored in the cache.
export async function getCachedFlight(flightId: string) {
  'use cache'
  cacheTag('flight:' + flightId)
  cacheLife('hours')

  return flightsContainer.getFlightController({ flightId })
}
