import { z } from 'zod'
import type { ISavePassengerEmailUseCase } from '@/src/booking/application/use-cases/save-passenger-email.use-case'
import { type ActionResult, failure, success, toFailure } from '@/src/booking/interface-adapters/action-result'
import { parsePassengerEmail } from '@/src/booking/interface-adapters/passenger-email'

const inputSchema = z.object({ bookingId: z.cuid(), email: z.string() })

export type ISavePassengerEmailController = ReturnType<typeof savePassengerEmailController>

export const savePassengerEmailController =
  (savePassengerEmailUseCase: ISavePassengerEmailUseCase) =>
  async (input: Partial<z.input<typeof inputSchema>>): Promise<ActionResult<null>> => {
    const parsed = inputSchema.safeParse(input)
    const email = parsed.success ? parsePassengerEmail(parsed.data.email) : null
    if (!parsed.success || !email) return failure('INVALID_INPUT')

    try {
      await savePassengerEmailUseCase(parsed.data.bookingId, email)
      return success(null)
    } catch (error) {
      return toFailure(error)
    }
  }
