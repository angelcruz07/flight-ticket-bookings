import type { BoardingPass } from '@/src/booking/entities/models/boarding-pass'

export interface ITicketMailer {
  /** False when neither Resend nor SMTP is configured. */
  readonly configured: boolean
  send(ticket: BoardingPass, pdf: Uint8Array): Promise<void>
}
