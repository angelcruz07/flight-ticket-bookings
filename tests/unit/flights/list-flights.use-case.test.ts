import { describe, expect, test } from 'bun:test'
import { listFlightsUseCase } from '@/src/flights/application/use-cases/list-flights.use-case'
import { FakeFlightsRepository, makeFlight } from '../../fakes/fake-flights.repository'

describe('listFlightsUseCase', () => {
  test('returns flights with origin, destination, departure and price', async () => {
    const repository = new FakeFlightsRepository([
      makeFlight({ id: 'f2', code: 'FB102', departsAt: new Date('2027-03-02T08:00:00Z') }),
      makeFlight({ id: 'f1', code: 'FB101' })
    ])

    const flights = await listFlightsUseCase(repository)()

    expect(flights.map((flight) => flight.id)).toEqual(['f1', 'f2'])
    expect(flights[0]).toMatchObject({
      origin: 'Mexico City',
      destination: 'New York',
      priceCents: 32000
    })
    expect(flights[0].departsAt).toBeInstanceOf(Date)
  })

  test('returns an empty list when there are no flights', async () => {
    const flights = await listFlightsUseCase(new FakeFlightsRepository())()

    expect(flights).toEqual([])
  })
})
