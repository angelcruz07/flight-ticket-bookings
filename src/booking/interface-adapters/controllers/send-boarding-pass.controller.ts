import { z } from 'zod'
import type { ISendBoardingPassUseCase } from '@/src/booking/application/use-cases/send-boarding-pass.use-case'
import { type ActionResult, failure, success, toFailure } from '@/src/booking/interface-adapters/action-result'
import { parsePassengerEmail } from '@/src/booking/interface-adapters/passenger-email'

const inputSchema = z.object({ bookingId: z.cuid(), email: z.string() })

export type ISendBoardingPassController = ReturnType<typeof sendBoardingPassController>

export const sendBoardingPassController =
  (sendBoardingPassUseCase: ISendBoardingPassUseCase) =>
  async (input: Partial<z.input<typeof inputSchema>>): Promise<ActionResult<{ emailed: boolean }>> => {
    const parsed = inputSchema.safeParse(input)
    const email = parsed.success ? parsePassengerEmail(parsed.data.email) : null
    if (!parsed.success || !email) return failure('INVALID_INPUT')

    try {
      return success(await sendBoardingPassUseCase(parsed.data.bookingId, email))
    } catch (error) {
      return toFailure(error)
    }
  }
