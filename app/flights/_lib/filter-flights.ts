import type { FlightDTO } from '@/src/flights/interface-adapters/flight.dto'

export type FlightQuery = {
  from?: string
  to?: string
  date?: string
}

const DAY = /^\d{4}-\d{2}-\d{2}$/

export function readQueryValue(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value
  return raw?.trim() ?? ''
}

export function normalizeFlightQuery(query: FlightQuery): {
  from: string
  to: string
  date: string
} {
  const date = query.date?.trim() ?? ''
  return {
    from: query.from?.trim() ?? '',
    to: query.to?.trim() ?? '',
    date: DAY.test(date) ? date : ''
  }
}

export function filterFlights(
  flights: FlightDTO[],
  query: FlightQuery
): FlightDTO[] {
  const { from, to, date } = normalizeFlightQuery(query)
  const origin = from.toLowerCase()
  const destination = to.toLowerCase()

  return flights.filter((flight) => {
    if (origin && flight.origin.toLowerCase() !== origin) return false
    if (destination && flight.destination.toLowerCase() !== destination)
      return false
    if (date && !flight.departsAt.startsWith(date)) return false
    return true
  })
}
