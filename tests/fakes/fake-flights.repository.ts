import type { IFlightsRepository } from '@/src/flights/application/repositories/flights.repository.interface'
import type { Flight } from '@/src/flights/entities/models/flight'

export class FakeFlightsRepository implements IFlightsRepository {
  constructor(private readonly flights: Flight[] = []) {}

  async list(): Promise<Flight[]> {
    return [...this.flights].sort((a, b) => a.departsAt.getTime() - b.departsAt.getTime())
  }

  async findById(id: string): Promise<Flight | null> {
    return this.flights.find((flight) => flight.id === id) ?? null
  }
}

export function makeFlight(overrides: Partial<Flight> = {}): Flight {
  return {
    id: 'flight-1',
    code: 'FB101',
    origin: 'Mexico City',
    destination: 'New York',
    departsAt: new Date('2027-03-01T08:00:00Z'),
    arrivesAt: new Date('2027-03-01T12:40:00Z'),
    priceCents: 32000,
    currency: 'usd',
    ...overrides
  }
}
