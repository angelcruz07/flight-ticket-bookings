import type { IFlightsRepository } from '@/src/flights/application/repositories/flights.repository.interface'
import type { Flight } from '@/src/flights/entities/models/flight'

export type IListFlightsUseCase = ReturnType<typeof listFlightsUseCase>

export const listFlightsUseCase = (flightsRepository: IFlightsRepository) => async (): Promise<Flight[]> => {
  return flightsRepository.list()
}
