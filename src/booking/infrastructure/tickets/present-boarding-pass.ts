import { boardingPassFilename, type BoardingPass } from '@/src/booking/entities/models/boarding-pass'

const DAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

export interface PresentedBoardingPass {
  passengerName: string
  greetingName: string
  email: string
  flightCode: string
  origin: string
  destination: string
  departureDate: string
  departureTime: string
  arrivalDate: string
  arrivalTime: string
  seatLabel: string
  price: string
  reference: string
  duration: string
  filename: string
}

// UTC, same clock the rest of the site prints, without locale-specific spaces
// that the PDF font cannot encode.
export function presentBoardingPass(ticket: BoardingPass): PresentedBoardingPass {
  const passengerName = displayName(ticket.passengerName, ticket.email)
  const departure = formatUtc(ticket.departsAt)
  const arrival = formatUtc(ticket.arrivesAt)

  return {
    passengerName,
    greetingName: passengerName.split(/\s+/)[0] ?? passengerName,
    email: ticket.email.trim(),
    flightCode: ticket.flightCode.trim(),
    origin: ticket.origin.trim(),
    destination: ticket.destination.trim(),
    departureDate: departure.date,
    departureTime: departure.time,
    arrivalDate: arrival.date,
    arrivalTime: arrival.time,
    seatLabel: ticket.seatLabel.trim(),
    price: formatPrice(ticket.amountCents, ticket.currency),
    reference: ticket.bookingId,
    duration: formatDuration(ticket.departsAt, ticket.arrivesAt),
    filename: boardingPassFilename(ticket)
  }
}

function displayName(name: string, email: string): string {
  const trimmed = name.trim()
  if (trimmed && trimmed.toLowerCase() !== 'anonymous') return trimmed
  const local = email.trim().split('@')[0]
  return local || 'Pasajero'
}

function formatUtc(date: Date): { date: string; time: string } {
  const day = DAYS[date.getUTCDay()]
  const month = MONTHS[date.getUTCMonth()]
  const hours = String(date.getUTCHours()).padStart(2, '0')
  const minutes = String(date.getUTCMinutes()).padStart(2, '0')
  return {
    date: `${day} ${date.getUTCDate()} ${month} ${date.getUTCFullYear()}`,
    time: `${hours}:${minutes} UTC`
  }
}

function formatDuration(departsAt: Date, arrivesAt: Date): string {
  const totalMinutes = Math.max(0, Math.round((arrivesAt.getTime() - departsAt.getTime()) / 60000))
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) return `${minutes}m`
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`
}

function formatPrice(amountCents: number, currency: string): string {
  const amount = (amountCents / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
  return currency.toLowerCase() === 'usd' ? `$${amount}` : `${amount} ${currency.toUpperCase()}`
}
