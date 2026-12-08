import { UnauthenticatedError } from '@/src/auth/entities/errors/auth.errors'
import type { ITicketsRepository } from '@/src/booking/application/repositories/tickets.repository.interface'
import type { ITicketDocument } from '@/src/booking/application/services/ticket-document.interface'
import type { ICurrentUserProvider } from '@/src/booking/application/services/current-user.interface'
import { boardingPassFilename } from '@/src/booking/entities/models/boarding-pass'
import { BookingNotFoundError } from '@/src/booking/entities/errors/booking.errors'

export type IGetTicketPdfUseCase = ReturnType<typeof getTicketPdfUseCase>

export const getTicketPdfUseCase =
  (currentUser: ICurrentUserProvider, tickets: ITicketsRepository, document: ITicketDocument) =>
  async (bookingId: string): Promise<{ filename: string; pdf: Uint8Array }> => {
    const userId = await currentUser.getUserId()
    if (!userId) throw new UnauthenticatedError()

    const ticket = await tickets.findOwnedConfirmed(bookingId, userId)
    if (!ticket) throw new BookingNotFoundError()

    return { filename: boardingPassFilename(ticket), pdf: await document.render(ticket) }
  }
