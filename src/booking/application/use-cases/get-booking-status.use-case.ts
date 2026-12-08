import { UnauthenticatedError } from '@/src/auth/entities/errors/auth.errors'
import type { IBookingsRepository } from '@/src/booking/application/repositories/bookings.repository.interface'
import type { ICurrentUserProvider } from '@/src/booking/application/services/current-user.interface'
import { BookingNotFoundError } from '@/src/booking/entities/errors/booking.errors'
import type { BookingStatus } from '@/src/booking/entities/models/booking'

export type IGetBookingStatusUseCase = ReturnType<typeof getBookingStatusUseCase>

export const getBookingStatusUseCase =
  (currentUser: ICurrentUserProvider, bookings: IBookingsRepository) =>
  async (
    bookingId: string
  ): Promise<{
    bookingId: string
    status: BookingStatus
    seatLabel: string
    flightCode: string
    ticketEmailed: boolean
    needsEmail: boolean
  }> => {
    const caller = await currentUser.getCaller()
    if (!caller) {
      throw new UnauthenticatedError()
    }

    // findForUser only returns the caller's own bookings.
    const booking = await bookings.findForUser(bookingId, caller.id)
    if (!booking) {
      throw new BookingNotFoundError()
    }
    return {
      bookingId: booking.id,
      status: booking.status,
      seatLabel: booking.seatLabel,
      flightCode: booking.flightCode,
      ticketEmailed: booking.ticketSentAt !== null,
      needsEmail: caller.isAnonymous && booking.passengerEmail === null && booking.ticketSentAt === null
    }
  }
