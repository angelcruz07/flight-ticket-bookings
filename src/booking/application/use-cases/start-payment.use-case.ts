import { UnauthenticatedError } from '@/src/auth/entities/errors/auth.errors'
import type { IBookingsRepository } from '@/src/booking/application/repositories/bookings.repository.interface'
import type { ISeatInventoryRepository } from '@/src/booking/application/repositories/seat-inventory.repository.interface'
import type { ICurrentUserProvider } from '@/src/booking/application/services/current-user.interface'
import { HoldExpiredError, PassengerEmailRequiredError } from '@/src/booking/entities/errors/booking.errors'

export type IStartPaymentUseCase = ReturnType<typeof startPaymentUseCase>

// Stops the hold timer: from here the seat is only freed by the payment outcome.
export const startPaymentUseCase =
  (currentUser: ICurrentUserProvider, inventory: ISeatInventoryRepository, bookings: IBookingsRepository) =>
  async (bookingId: string): Promise<void> => {
    const caller = await currentUser.getCaller()
    if (!caller) {
      throw new UnauthenticatedError()
    }

    if (caller.isAnonymous) {
      const booking = await bookings.findForUser(bookingId, caller.id)
      if (!booking?.passengerEmail) throw new PassengerEmailRequiredError()
    }

    const started = await inventory.markPaymentPending({ bookingId, userId: caller.id })
    if (!started) {
      throw new HoldExpiredError()
    }
  }
