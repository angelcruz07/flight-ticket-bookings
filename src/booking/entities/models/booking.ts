import type { SeatStatus } from '@/src/booking/entities/models/seat'

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'FAILED' | 'EXPIRED'
export type PaymentStatus = 'REQUIRES_PAYMENT' | 'SUCCEEDED' | 'FAILED'

// A booking as its owner sees it, joined with seat, flight and payment state.
export interface BookingDetails {
  id: string
  userId: string
  seatId: string
  seatLabel: string
  seatStatus: SeatStatus
  holdExpiresAt: Date | null
  flightCode: string
  origin: string
  destination: string
  amountCents: number
  currency: string
  // Inbox a guest gave us for the boarding pass. Null uses the account email.
  passengerEmail: string | null
  status: BookingStatus
  // Set once the boarding-pass email is claimed; null until then.
  ticketSentAt: Date | null
  payment: { paymentIntentId: string; status: PaymentStatus } | null
  // Database clock at read time, so clients can run a skew-safe countdown.
  dbNow: Date
}
