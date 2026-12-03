import type { IListFlightsUseCase } from '@/src/flights/application/use-cases/list-flights.use-case'
import { type FlightDTO, toFlightDTO } from '@/src/flights/interface-adapters/flight.dto'

export type IListFlightsController = ReturnType<typeof listFlightsController>

export const listFlightsController = (listFlightsUseCase: IListFlightsUseCase) => async (): Promise<FlightDTO[]> => {
  const flights = await listFlightsUseCase()
  return flights.map(toFlightDTO)
}
