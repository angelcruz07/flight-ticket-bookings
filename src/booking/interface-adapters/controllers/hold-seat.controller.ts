import { z } from 'zod'
import type { IHoldSeatUseCase } from '@/src/booking/application/use-cases/hold-seat.use-case'
import { type ActionResult, failure, success, toFailure } from '@/src/booking/interface-adapters/action-result'

const inputSchema = z.object({ seatId: z.cuid() })

export type HoldDTO = { seatId: string; bookingId: string; holdExpiresAt: string }

export type IHoldSeatController = ReturnType<typeof holdSeatController>

export const holdSeatController =
  (holdSeatUseCase: IHoldSeatUseCase) =>
  async (input: Partial<z.input<typeof inputSchema>>): Promise<ActionResult<HoldDTO>> => {
    const parsed = inputSchema.safeParse(input)
    if (!parsed.success) return failure('INVALID_INPUT')

    try {
      const hold = await holdSeatUseCase(parsed.data.seatId)
      return success({ seatId: hold.seatId, bookingId: hold.bookingId, holdExpiresAt: hold.holdExpiresAt.toISOString() })
    } catch (error) {
      return toFailure(error)
    }
  }
