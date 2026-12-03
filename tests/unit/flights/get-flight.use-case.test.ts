import { describe, expect, test } from 'bun:test'
import { getFlightUseCase } from '@/src/flights/application/use-cases/get-flight.use-case'
import { FlightNotFoundError } from '@/src/flights/entities/errors/flight.errors'
import { FakeFlightsRepository, makeFlight } from '../../fakes/fake-flights.repository'

describe('getFlightUseCase', () => {
  test('returns an existing flight', async () => {
    const repository = new FakeFlightsRepository([makeFlight({ id: 'f1' })])

    const flight = await getFlightUseCase(repository)('f1')

    expect(flight.id).toBe('f1')
    expect(flight.code).toBe('FB101')
  })

  test('throws FlightNotFoundError for an unknown id', async () => {
    const repository = new FakeFlightsRepository([makeFlight({ id: 'f1' })])

    await expect(getFlightUseCase(repository)('missing')).rejects.toBeInstanceOf(FlightNotFoundError)
  })
})
