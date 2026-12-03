import type { Flight } from '@/src/flights/entities/models/flight'

// Catalog port: flights carry no seat state, so reads here are safe to cache.
export interface IFlightsRepository {
  list(): Promise<Flight[]>
  findById(id: string): Promise<Flight | null>
}
