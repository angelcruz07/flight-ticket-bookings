import { UnauthenticatedError } from '@/src/auth/entities/errors/auth.errors'
import type { IBookingsRepository } from '@/src/booking/application/repositories/bookings.repository.interface'
import type { ICurrentUserProvider } from '@/src/booking/application/services/current-user.interface'
import { BookingNotFoundError } from '@/src/booking/entities/errors/booking.errors'

export type ISendBoardingPassUseCase = ReturnType<typeof sendBoardingPassUseCase>

// A confirmed guest who never left an inbox can still receive the pass from the confirmation page.
export const sendBoardingPassUseCase =
  (
    currentUser: ICurrentUserProvider,
    bookings: IBookingsRepository,
    deliverBooking: (bookingId: string) => Promise<boolean>
  ) =>
  async (bookingId: string, email: string): Promise<{ emailed: boolean }> => {
    const caller = await currentUser.getCaller()
    if (!caller) throw new UnauthenticatedError()

    const booking = await bookings.findForUser(bookingId, caller.id)
    if (!booking || booking.status !== 'CONFIRMED') throw new BookingNotFoundError()

    const saved = await bookings.setPassengerEmail({ bookingId, userId: caller.id, email })
    if (!saved && booking.passengerEmail !== email) throw new BookingNotFoundError()

    return { emailed: await deliverBooking(bookingId) }
  }
