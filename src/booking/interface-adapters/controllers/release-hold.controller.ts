import { z } from 'zod'
import type { IReleaseHoldUseCase } from '@/src/booking/application/use-cases/release-hold.use-case'
import { type ActionResult, failure, success, toFailure } from '@/src/booking/interface-adapters/action-result'

const inputSchema = z.object({ seatId: z.cuid() })

export type IReleaseHoldController = ReturnType<typeof releaseHoldController>

export const releaseHoldController =
  (releaseHoldUseCase: IReleaseHoldUseCase) =>
  async (input: Partial<z.input<typeof inputSchema>>): Promise<ActionResult<null>> => {
    const parsed = inputSchema.safeParse(input)
    if (!parsed.success) return failure('INVALID_INPUT')

    try {
      await releaseHoldUseCase(parsed.data.seatId)
      return success(null)
    } catch (error) {
      return toFailure(error)
    }
  }
