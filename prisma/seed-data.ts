export type SeedSeat = {
  label: string
  row: number
  column: string
}

export type SeedFlight = {
  code: string
  origin: string
  destination: string
  departsAt: Date
  arrivesAt: Date
  priceCents: number
  currency: string
  seats: SeedSeat[]
}

const SEAT_ROWS = [1, 2, 3, 4, 5]
const SEAT_COLUMNS = ['A', 'B', 'C', 'D', 'E', 'F']

// Fixed dates keep the seed deterministic: running it twice yields the same rows.
const FLIGHT_TEMPLATES = [
  {
    code: 'FB101',
    origin: 'Mexico City',
    destination: 'New York',
    departsAt: '2027-03-01T08:00:00Z',
    durationMinutes: 280,
    priceCents: 32000
  },
  {
    code: 'FB202',
    origin: 'Madrid',
    destination: 'Buenos Aires',
    departsAt: '2027-03-02T21:30:00Z',
    durationMinutes: 760,
    priceCents: 58000
  },
  {
    code: 'FB303',
    origin: 'Bogota',
    destination: 'Lima',
    departsAt: '2027-03-03T13:15:00Z',
    durationMinutes: 195,
    priceCents: 14500
  },
  {
    code: 'FB404',
    origin: 'Santiago',
    destination: 'Sao Paulo',
    departsAt: '2027-03-04T06:45:00Z',
    durationMinutes: 240,
    priceCents: 21000
  },
  {
    code: 'FB505',
    origin: 'Los Angeles',
    destination: 'Tokyo',
    departsAt: '2027-03-05T17:00:00Z',
    durationMinutes: 700,
    priceCents: 89000
  }
] as const

function buildSeats(): SeedSeat[] {
  return SEAT_ROWS.flatMap((row) =>
    SEAT_COLUMNS.map((column) => ({ label: `${row}${column}`, row, column }))
  )
}

export function buildSeedFlights(): SeedFlight[] {
  return FLIGHT_TEMPLATES.map((template) => {
    const departsAt = new Date(template.departsAt)
    return {
      code: template.code,
      origin: template.origin,
      destination: template.destination,
      departsAt,
      arrivesAt: new Date(departsAt.getTime() + template.durationMinutes * 60_000),
      priceCents: template.priceCents,
      currency: 'usd',
      seats: buildSeats()
    }
  })
}
