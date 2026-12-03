import { UnauthenticatedError } from '@/src/auth/entities/errors/auth.errors'
import type { ISeatInventoryRepository } from '@/src/booking/application/repositories/seat-inventory.repository.interface'
import type { ICurrentUserProvider } from '@/src/booking/application/services/current-user.interface'
import { HoldExpiredError } from '@/src/booking/entities/errors/booking.errors'

export type IStartPaymentUseCase = ReturnType<typeof startPaymentUseCase>

// Stops the hold timer: from here the seat is only freed by the payment outcome.
export const startPaymentUseCase =
  (currentUser: ICurrentUserProvider, inventory: ISeatInventoryRepository) =>
  async (bookingId: string): Promise<void> => {
    const userId = await currentUser.getUserId()
    if (!userId) {
      throw new UnauthenticatedError()
    }

    const started = await inventory.markPaymentPending({ bookingId, userId })
    if (!started) {
      throw new HoldExpiredError()
    }
  }
