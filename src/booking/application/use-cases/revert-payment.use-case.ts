import { UnauthenticatedError } from '@/src/auth/entities/errors/auth.errors'
import type { ISeatInventoryRepository } from '@/src/booking/application/repositories/seat-inventory.repository.interface'
import type { ICurrentUserProvider } from '@/src/booking/application/services/current-user.interface'
import { HoldExpiredError } from '@/src/booking/entities/errors/booking.errors'

export type IRevertPaymentUseCase = ReturnType<typeof revertPaymentUseCase>

// Undoes startPayment after a client-side confirmation error. The original hold
// expiry is kept, so repeated failures can never extend a hold.
// Returns false when there was nothing to revert (not the holder, seat already
// SOLD or released by a webhook).
export const revertPaymentUseCase =
  (currentUser: ICurrentUserProvider, inventory: ISeatInventoryRepository) =>
  async (bookingId: string): Promise<boolean> => {
    const userId = await currentUser.getUserId()
    if (!userId) {
      throw new UnauthenticatedError()
    }

    const outcome = await inventory.revertPayment({ bookingId, userId })
    if (outcome === 'expired') {
      throw new HoldExpiredError()
    }
    return outcome === 'reverted'
  }
