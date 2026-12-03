import { z } from 'zod'
import type { IRevertPaymentUseCase } from '@/src/booking/application/use-cases/revert-payment.use-case'
import { type ActionResult, failure, success, toFailure } from '@/src/booking/interface-adapters/action-result'

const inputSchema = z.object({ bookingId: z.cuid() })

export type IRevertPaymentController = ReturnType<typeof revertPaymentController>

export const revertPaymentController =
  (revertPaymentUseCase: IRevertPaymentUseCase) =>
  async (input: Partial<z.input<typeof inputSchema>>): Promise<ActionResult<{ reverted: boolean }>> => {
    const parsed = inputSchema.safeParse(input)
    if (!parsed.success) return failure('INVALID_INPUT')

    try {
      return success({ reverted: await revertPaymentUseCase(parsed.data.bookingId) })
    } catch (error) {
      return toFailure(error)
    }
  }
