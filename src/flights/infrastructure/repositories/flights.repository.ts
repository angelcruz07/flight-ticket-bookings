import type { IFlightsRepository } from '@/src/flights/application/repositories/flights.repository.interface'
import type { Flight } from '@/src/flights/entities/models/flight'
import type { PrismaClient } from '@/src/generated/prisma/client'

// Adapter: catalog reads only. Seat state lives in the booking context.
const flightSelect = {
  id: true,
  code: true,
  origin: true,
  destination: true,
  departsAt: true,
  arrivesAt: true,
  priceCents: true,
  currency: true
} as const

export class PrismaFlightsRepository implements IFlightsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(): Promise<Flight[]> {
    return this.prisma.flight.findMany({ select: flightSelect, orderBy: [{ departsAt: 'asc' }, { code: 'asc' }] })
  }

  async findById(id: string): Promise<Flight | null> {
    return this.prisma.flight.findUnique({ where: { id }, select: flightSelect })
  }
}
