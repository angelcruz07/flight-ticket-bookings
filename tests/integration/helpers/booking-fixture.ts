import type { PrismaClient } from '@/src/generated/prisma/client'

// One flight with a few seats and as many users as a test needs.
export async function createBookingFixture(prisma: PrismaClient, userCount = 2, seatCount = 3) {
  const users = await Promise.all(
    Array.from({ length: userCount }, (_, index) =>
      prisma.user.create({ data: { id: `user-${index + 1}`, name: `User ${index + 1}`, email: `user${index + 1}@example.com` } })
    )
  )
  const flight = await prisma.flight.create({
    data: {
      code: 'FB999',
      origin: 'A',
      destination: 'B',
      departsAt: new Date('2027-01-01T00:00:00Z'),
      arrivesAt: new Date('2027-01-01T02:00:00Z'),
      priceCents: 12345
    }
  })
  const columns = ['A', 'B', 'C', 'D', 'E', 'F']
  await prisma.seat.createMany({
    data: Array.from({ length: seatCount }, (_, index) => ({
      flightId: flight.id,
      label: `1${columns[index]}`,
      row: 1,
      column: columns[index]
    }))
  })
  const seats = await prisma.seat.findMany({ where: { flightId: flight.id }, orderBy: { label: 'asc' } })
  return { users, flight, seats }
}
