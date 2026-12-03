import { z } from 'zod'
import type { IGetBookingStatusUseCase } from '@/src/booking/application/use-cases/get-booking-status.use-case'
import { type ActionResult, failure, success, toFailure } from '@/src/booking/interface-adapters/action-result'

const inputSchema = z.object({ bookingId: z.cuid() })

export type BookingStatusDTO = Awaited<ReturnType<IGetBookingStatusUseCase>>

export type IGetBookingStatusController = ReturnType<typeof getBookingStatusController>

export const getBookingStatusController =
  (getBookingStatusUseCase: IGetBookingStatusUseCase) =>
  async (input: Partial<z.input<typeof inputSchema>>): Promise<ActionResult<BookingStatusDTO>> => {
    const parsed = inputSchema.safeParse(input)
    if (!parsed.success) return failure('INVALID_INPUT')

    try {
      return success(await getBookingStatusUseCase(parsed.data.bookingId))
    } catch (error) {
      return toFailure(error)
    }
  }
