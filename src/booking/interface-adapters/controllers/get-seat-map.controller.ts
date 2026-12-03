import { z } from 'zod'
import type { IGetSeatMapUseCase } from '@/src/booking/application/use-cases/get-seat-map.use-case'
import type { SeatViewState } from '@/src/booking/entities/models/seat'
import { type ActionResult, failure, success, toFailure } from '@/src/booking/interface-adapters/action-result'

const inputSchema = z.object({ flightId: z.cuid() })

export type SeatViewDTO = {
  id: string
  label: string
  row: number
  column: string
  state: SeatViewState
  holdExpiresAt: string | null
  bookingId: string | null
}

export type SeatMapDTO = { seats: SeatViewDTO[]; serverNow: string }

export type IGetSeatMapController = ReturnType<typeof getSeatMapController>

export const getSeatMapController =
  (getSeatMapUseCase: IGetSeatMapUseCase) =>
  async (input: Partial<z.input<typeof inputSchema>>): Promise<ActionResult<SeatMapDTO>> => {
    const parsed = inputSchema.safeParse(input)
    if (!parsed.success) return failure('INVALID_INPUT')

    try {
      const { seats, serverNow } = await getSeatMapUseCase(parsed.data.flightId)
      return success({
        seats: seats.map((seat) => ({ ...seat, holdExpiresAt: seat.holdExpiresAt?.toISOString() ?? null })),
        serverNow: serverNow.toISOString()
      })
    } catch (error) {
      return toFailure(error)
    }
  }
