import { UnauthenticatedError } from '@/src/auth/entities/errors/auth.errors'
import type { ISeatInventoryRepository } from '@/src/booking/application/repositories/seat-inventory.repository.interface'
import type { ICurrentUserProvider } from '@/src/booking/application/services/current-user.interface'
import type { Hold } from '@/src/booking/entities/models/hold'

export type IHoldSeatUseCase = ReturnType<typeof holdSeatUseCase>

export const holdSeatUseCase =
  (currentUser: ICurrentUserProvider, inventory: ISeatInventoryRepository, options: { holdSeconds: number }) =>
  async (seatId: string): Promise<Hold> => {
    const userId = await currentUser.getUserId()
    if (!userId) {
      throw new UnauthenticatedError()
    }

    return inventory.hold({ seatId, userId, holdSeconds: options.holdSeconds })
  }
