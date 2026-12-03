import type { Flight } from '@/src/flights/entities/models/flight'

// Plain, serializable shape handed to the UI (no Date instances, no Prisma types).
export type FlightDTO = {
  id: string
  code: string
  origin: string
  destination: string
  departsAt: string
  arrivesAt: string
  priceCents: number
  currency: string
}

export function toFlightDTO(flight: Flight): FlightDTO {
  return {
    id: flight.id,
    code: flight.code,
    origin: flight.origin,
    destination: flight.destination,
    departsAt: flight.departsAt.toISOString(),
    arrivesAt: flight.arrivesAt.toISOString(),
    priceCents: flight.priceCents,
    currency: flight.currency
  }
}
