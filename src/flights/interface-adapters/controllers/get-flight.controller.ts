import { z } from 'zod'
import type { IGetFlightUseCase } from '@/src/flights/application/use-cases/get-flight.use-case'
import { type FlightDTO, toFlightDTO } from '@/src/flights/interface-adapters/flight.dto'
import { InputParseError } from '@/src/shared/entities/errors/common.errors'

const getFlightInputSchema = z.object({ flightId: z.cuid() })

export type IGetFlightController = ReturnType<typeof getFlightController>

export const getFlightController =
  (getFlightUseCase: IGetFlightUseCase) =>
  async (input: Partial<z.input<typeof getFlightInputSchema>>): Promise<FlightDTO> => {
    const parsed = getFlightInputSchema.safeParse(input)
    if (!parsed.success) {
      throw new InputParseError('Invalid flight id', z.flattenError(parsed.error).fieldErrors)
    }

    const flight = await getFlightUseCase(parsed.data.flightId)
    return toFlightDTO(flight)
  }
