import type { ISeatInventoryRepository } from '@/src/booking/application/repositories/seat-inventory.repository.interface'
import type { ICurrentUserProvider } from '@/src/booking/application/services/current-user.interface'
import type { Hold } from '@/src/booking/entities/models/hold'

export type IHoldSeatUseCase = ReturnType<typeof holdSeatUseCase>

export const holdSeatUseCase =
  (currentUser: ICurrentUserProvider, inventory: ISeatInventoryRepository, options: { holdSeconds: number }) =>
  async (seatId: string): Promise<Hold> => {
    // A visitor without a session becomes a guest (a real anonymous user), so the
    // hold stays keyed by a user id exactly like for a registered account.
    const userId = await currentUser.ensureUserId()

    return inventory.hold({ seatId, userId, holdSeconds: options.holdSeconds })
  }
