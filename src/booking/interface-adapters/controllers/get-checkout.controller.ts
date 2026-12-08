import { z } from 'zod'
import type { IGetCheckoutUseCase } from '@/src/booking/application/use-cases/get-checkout.use-case'
import { type ActionResult, failure, success, toFailure } from '@/src/booking/interface-adapters/action-result'

const inputSchema = z.object({ bookingId: z.cuid() })

export type CheckoutDTO = {
  bookingId: string
  clientSecret: string
  amountCents: number
  currency: string
  seatLabel: string
  flightCode: string
  origin: string
  destination: string
  // Null once payment started: the hold timer no longer applies.
  holdExpiresAt: string | null
  serverNow: string
  seatStatus: 'HELD' | 'PAYMENT_PENDING'
  passengerEmail: string | null
  askForEmail: boolean
}

export type IGetCheckoutController = ReturnType<typeof getCheckoutController>

export const getCheckoutController =
  (getCheckoutUseCase: IGetCheckoutUseCase) =>
  async (input: Partial<z.input<typeof inputSchema>>): Promise<ActionResult<CheckoutDTO>> => {
    const parsed = inputSchema.safeParse(input)
    if (!parsed.success) return failure('INVALID_INPUT')

    try {
      const checkout = await getCheckoutUseCase(parsed.data.bookingId)
      return success({
        ...checkout,
        holdExpiresAt: checkout.holdExpiresAt?.toISOString() ?? null,
        serverNow: checkout.serverNow.toISOString()
      })
    } catch (error) {
      return toFailure(error)
    }
  }
