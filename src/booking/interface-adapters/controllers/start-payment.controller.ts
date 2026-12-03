import { z } from 'zod'
import type { IStartPaymentUseCase } from '@/src/booking/application/use-cases/start-payment.use-case'
import { type ActionResult, failure, success, toFailure } from '@/src/booking/interface-adapters/action-result'

const inputSchema = z.object({ bookingId: z.cuid() })

export type IStartPaymentController = ReturnType<typeof startPaymentController>

export const startPaymentController =
  (startPaymentUseCase: IStartPaymentUseCase) =>
  async (input: Partial<z.input<typeof inputSchema>>): Promise<ActionResult<null>> => {
    const parsed = inputSchema.safeParse(input)
    if (!parsed.success) return failure('INVALID_INPUT')

    try {
      await startPaymentUseCase(parsed.data.bookingId)
      return success(null)
    } catch (error) {
      return toFailure(error)
    }
  }
