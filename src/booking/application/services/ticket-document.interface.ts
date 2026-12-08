import type { BoardingPass } from '@/src/booking/entities/models/boarding-pass'

export interface ITicketDocument {
  render(ticket: BoardingPass): Promise<Uint8Array>
}
