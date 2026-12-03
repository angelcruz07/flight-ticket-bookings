import { describe, expect, test } from 'bun:test'
import { getFlightUseCase } from '@/src/flights/application/use-cases/get-flight.use-case'
import { listFlightsUseCase } from '@/src/flights/application/use-cases/list-flights.use-case'
import { FlightNotFoundError } from '@/src/flights/entities/errors/flight.errors'
import { getFlightController } from '@/src/flights/interface-adapters/controllers/get-flight.controller'
import { listFlightsController } from '@/src/flights/interface-adapters/controllers/list-flights.controller'
import { InputParseError } from '@/src/shared/entities/errors/common.errors'
import { FakeFlightsRepository, makeFlight } from '../../fakes/fake-flights.repository'

const VALID_ID = 'cmpa1b2c3d4e5f6g7h8i9j0k1'

describe('listFlightsController', () => {
  test('returns plain DTOs with ISO dates', async () => {
    const repository = new FakeFlightsRepository([makeFlight({ id: VALID_ID })])

    const result = await listFlightsController(listFlightsUseCase(repository))()

    expect(result).toEqual([
      {
        id: VALID_ID,
        code: 'FB101',
        origin: 'Mexico City',
        destination: 'New York',
        departsAt: '2027-03-01T08:00:00.000Z',
        arrivesAt: '2027-03-01T12:40:00.000Z',
        priceCents: 32000,
        currency: 'usd'
      }
    ])
  })
})

describe('getFlightController', () => {
  const controller = (flights = [makeFlight({ id: VALID_ID })]) =>
    getFlightController(getFlightUseCase(new FakeFlightsRepository(flights)))

  test('returns a plain DTO for a valid id', async () => {
    const result = await controller()({ flightId: VALID_ID })

    expect(result.id).toBe(VALID_ID)
    expect(typeof result.departsAt).toBe('string')
  })

  test('rejects an invalid flight id with InputParseError', async () => {
    await expect(controller()({ flightId: 'not a cuid!' })).rejects.toBeInstanceOf(InputParseError)
  })

  test('rejects a missing flight id with InputParseError', async () => {
    await expect(controller()({})).rejects.toBeInstanceOf(InputParseError)
  })

  test('propagates FlightNotFoundError for an unknown but valid id', async () => {
    await expect(controller([])({ flightId: VALID_ID })).rejects.toBeInstanceOf(FlightNotFoundError)
  })
})
