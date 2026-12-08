import { UnauthenticatedError } from '@/src/auth/entities/errors/auth.errors'
import type { IBookingsRepository } from '@/src/booking/application/repositories/bookings.repository.interface'
import type { ICurrentUserProvider } from '@/src/booking/application/services/current-user.interface'
import { BookingNotFoundError } from '@/src/booking/entities/errors/booking.errors'

export type ISavePassengerEmailUseCase = ReturnType<typeof savePassengerEmailUseCase>

export const savePassengerEmailUseCase =
  (currentUser: ICurrentUserProvider, bookings: IBookingsRepository) =>
  async (bookingId: string, email: string): Promise<void> => {
    const caller = await currentUser.getCaller()
    if (!caller) throw new UnauthenticatedError()

    const saved = await bookings.setPassengerEmail({ bookingId, userId: caller.id, email })
    if (!saved) throw new BookingNotFoundError()
  }
