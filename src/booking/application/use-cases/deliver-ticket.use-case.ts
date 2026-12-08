import type { ITicketsRepository } from '@/src/booking/application/repositories/tickets.repository.interface'
import type { ITicketDocument } from '@/src/booking/application/services/ticket-document.interface'
import type { ITicketMailer } from '@/src/booking/application/services/ticket-mailer.interface'
import type { BoardingPass } from '@/src/booking/entities/models/boarding-pass'

export type IDeliverTicketUseCase = ReturnType<typeof deliverTicketUseCase>
export type IDeliverBookingPassUseCase = ReturnType<typeof deliverBookingPassUseCase>

// True when a message went out. False when mail is off or there was nothing left to send.
async function sendClaimed(
  tickets: ITicketsRepository,
  document: ITicketDocument,
  mailer: ITicketMailer,
  claim: () => Promise<BoardingPass | null>
): Promise<boolean> {
  if (!mailer.configured) return false

  const ticket = await claim()
  if (!ticket) return false

  try {
    const pdf = await document.render(ticket)
    await mailer.send(ticket, pdf)
    return true
  } catch (error) {
    await tickets.releaseClaim(ticket.bookingId)
    throw error
  }
}

// Runs after a successful payment. The claim is taken before the send so two
// webhook deliveries cannot mail two copies. A failure gives the claim back.
export const deliverTicketUseCase =
  (tickets: ITicketsRepository, document: ITicketDocument, mailer: ITicketMailer) =>
  async (paymentIntentId: string): Promise<void> => {
    await sendClaimed(tickets, document, mailer, () => tickets.claimUnsent(paymentIntentId))
  }

export const deliverBookingPassUseCase =
  (tickets: ITicketsRepository, document: ITicketDocument, mailer: ITicketMailer) =>
  (bookingId: string): Promise<boolean> =>
    sendClaimed(tickets, document, mailer, () => tickets.claimUnsentBooking(bookingId))
