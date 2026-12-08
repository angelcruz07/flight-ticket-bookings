// Everything printed on a boarding pass. Dates stay raw so formatting lives
// with the document and the email, not in the domain.
export interface BoardingPass {
  bookingId: string
  passengerName: string
  email: string
  flightCode: string
  origin: string
  destination: string
  departsAt: Date
  arrivesAt: Date
  seatLabel: string
  amountCents: number
  currency: string
}

export function boardingPassFilename(ticket: Pick<BoardingPass, 'flightCode' | 'seatLabel'>): string {
  const flight = ticket.flightCode.replace(/[^A-Za-z0-9]+/g, '') || 'vuelo'
  const seat = ticket.seatLabel.replace(/[^A-Za-z0-9]+/g, '') || 'asiento'
  return `pase-${flight}-${seat}.pdf`
}
