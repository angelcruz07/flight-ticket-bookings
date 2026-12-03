import { UnauthenticatedError } from '@/src/auth/entities/errors/auth.errors'
import type { ISeatInventoryRepository } from '@/src/booking/application/repositories/seat-inventory.repository.interface'
import type { ICurrentUserProvider } from '@/src/booking/application/services/current-user.interface'
import { HoldNotReleasableError } from '@/src/booking/entities/errors/booking.errors'

export type IReleaseHoldUseCase = ReturnType<typeof releaseHoldUseCase>

export const releaseHoldUseCase =
  (currentUser: ICurrentUserProvider, inventory: ISeatInventoryRepository) =>
  async (seatId: string): Promise<void> => {
    const userId = await currentUser.getUserId()
    if (!userId) {
      throw new UnauthenticatedError()
    }

    const released = await inventory.release({ seatId, userId })
    if (!released) {
      throw new HoldNotReleasableError()
    }
  }
