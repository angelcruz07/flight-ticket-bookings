import { cacheLife, cacheTag } from 'next/cache'
import { airportLabel } from '@/app/_lib/airports'
import { formatDate } from '@/app/flights/_lib/format'
import { getCachedFlights } from '@/app/flights/_lib/get-cached-flights'
import { FlightSearchForm } from './flight-search-form'

export async function FlightSearchPanel() {
  'use cache'
  cacheTag('flights')
  cacheLife('hours')

  const flights = await getCachedFlights()
  const cities = [
    ...new Set(flights.flatMap((flight) => [flight.origin, flight.destination]))
  ].sort((a, b) => airportLabel(a).localeCompare(airportLabel(b), 'es'))
  const dates = [
    ...new Set(flights.map((flight) => flight.departsAt.slice(0, 10)))
  ].sort()

  return (
    <FlightSearchForm
      cities={cities.map((city) => ({
        value: city,
        label: airportLabel(city)
      }))}
      dates={dates.map((day) => ({
        value: day,
        label: formatDate(`${day}T00:00:00.000Z`)
      }))}
    />
  )
}
