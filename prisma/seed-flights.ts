import type { PrismaClient } from '@/src/generated/prisma/client'
import { buildSeedFlights } from './seed-data'

// Idempotent: flights are upserted by code and seats are inserted with
// skipDuplicates against @@unique([flightId, label]). Existing seat state
// (holds, sales) is never overwritten, so re-seeding is safe on a live database.
export async function seedFlights(prisma: PrismaClient): Promise<void> {
  for (const { seats, ...flight } of buildSeedFlights()) {
    const { id } = await prisma.flight.upsert({
      where: { code: flight.code },
      update: {
        origin: flight.origin,
        destination: flight.destination,
        departsAt: flight.departsAt,
        arrivesAt: flight.arrivesAt,
        priceCents: flight.priceCents,
        currency: flight.currency
      },
      create: flight,
      select: { id: true }
    })

    await prisma.seat.createMany({
      data: seats.map((seat) => ({ ...seat, flightId: id })),
      skipDuplicates: true
    })
  }
}
