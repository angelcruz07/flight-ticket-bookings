import type { IFlightsRepository } from '@/src/flights/application/repositories/flights.repository.interface'
import { FlightNotFoundError } from '@/src/flights/entities/errors/flight.errors'
import type { Flight } from '@/src/flights/entities/models/flight'

export type IGetFlightUseCase = ReturnType<typeof getFlightUseCase>

export const getFlightUseCase =
  (flightsRepository: IFlightsRepository) =>
  async (flightId: string): Promise<Flight> => {
    const flight = await flightsRepository.findById(flightId)
    if (!flight) {
      throw new FlightNotFoundError()
    }
    return flight
  }
