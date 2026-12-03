import type { ISeatInventoryRepository } from '@/src/booking/application/repositories/seat-inventory.repository.interface'
import { ActiveHoldExistsError, SeatUnavailableError } from '@/src/booking/entities/errors/booking.errors'
import type { Hold } from '@/src/booking/entities/models/hold'
import type { SeatRecord } from '@/src/booking/entities/models/seat'

interface FakeBooking {
  id: string
  userId: string
  seatId: string
  status: 'PENDING' | 'EXPIRED'
}

// In-memory mirror of the SQL semantics. `now` plays the role of the database clock.
export class FakeSeatInventory implements ISeatInventoryRepository {
  readonly bookings: FakeBooking[] = []
  private nextId = 1

  constructor(
    public seats: SeatRecord[] = [],
    public now: Date = new Date('2027-01-01T10:00:00Z')
  ) {}

  seat(id: string): SeatRecord {
    const seat = this.seats.find((candidate) => candidate.id === id)
    if (!seat) throw new Error(`Unknown seat ${id}`)
    return seat
  }

  advance(seconds: number): void {
    this.now = new Date(this.now.getTime() + seconds * 1000)
  }

  async hold({ seatId, userId, holdSeconds }: { seatId: string; userId: string; holdSeconds: number }): Promise<Hold> {
    const seat = this.seat(seatId)

    if (seat.status === 'HELD' && seat.holderId === userId && !this.isExpired(seat)) {
      const booking = this.bookings.find((b) => b.seatId === seatId && b.status === 'PENDING')
      return { seatId, bookingId: booking!.id, holdExpiresAt: seat.holdExpiresAt! }
    }

    const hasOtherActiveHold = this.seats.some(
      (other) => other.id !== seatId && other.holderId === userId && this.isActiveHold(other)
    )
    if (hasOtherActiveHold) throw new ActiveHoldExistsError()

    const takeable = seat.status === 'AVAILABLE' || (seat.status === 'HELD' && this.isExpired(seat))
    if (!takeable) throw new SeatUnavailableError()

    for (const previous of this.bookings) {
      if (previous.seatId === seatId && previous.status === 'PENDING') previous.status = 'EXPIRED'
    }
    const holdExpiresAt = new Date(this.now.getTime() + holdSeconds * 1000)
    seat.status = 'HELD'
    seat.holderId = userId
    seat.holdExpiresAt = holdExpiresAt
    const booking: FakeBooking = { id: `booking-${this.nextId++}`, userId, seatId, status: 'PENDING' }
    this.bookings.push(booking)
    seat.activeBookingId = booking.id
    return { seatId, bookingId: booking.id, holdExpiresAt }
  }

  async release({ seatId, userId }: { seatId: string; userId: string }): Promise<boolean> {
    const seat = this.seat(seatId)
    if (seat.status !== 'HELD' || seat.holderId !== userId) return false

    seat.status = 'AVAILABLE'
    seat.holderId = null
    seat.holdExpiresAt = null
    seat.activeBookingId = null
    for (const booking of this.bookings) {
      if (booking.seatId === seatId && booking.status === 'PENDING') booking.status = 'EXPIRED'
    }
    return true
  }

  async markPaymentPending({ bookingId, userId }: { bookingId: string; userId: string }): Promise<boolean> {
    const booking = this.bookings.find((candidate) => candidate.id === bookingId)
    if (!booking || booking.userId !== userId || booking.status !== 'PENDING') return false
    const seat = this.seat(booking.seatId)
    if (seat.holderId !== userId) return false
    if (seat.status === 'PAYMENT_PENDING') return true
    if (seat.status !== 'HELD' || this.isExpired(seat)) return false
    seat.status = 'PAYMENT_PENDING'
    return true
  }

  async revertPayment({ bookingId, userId }: { bookingId: string; userId: string }): Promise<'reverted' | 'expired' | 'ignored'> {
    const booking = this.bookings.find((candidate) => candidate.id === bookingId)
    if (!booking || booking.userId !== userId || booking.status !== 'PENDING') return 'ignored'
    const seat = this.seat(booking.seatId)
    if (seat.status !== 'PAYMENT_PENDING' || seat.holderId !== userId) return 'ignored'

    if (this.isExpired(seat)) {
      seat.status = 'AVAILABLE'
      seat.holderId = null
      seat.holdExpiresAt = null
      seat.activeBookingId = null
      booking.status = 'EXPIRED'
      return 'expired'
    }
    seat.status = 'HELD'
    return 'reverted'
  }

  async getSeatMap(flightId: string): Promise<{ seats: SeatRecord[]; dbNow: Date }> {
    return { seats: this.seats.filter((seat) => seat.flightId === flightId).map((seat) => ({ ...seat })), dbNow: this.now }
  }

  private isExpired(seat: SeatRecord): boolean {
    return seat.holdExpiresAt !== null && seat.holdExpiresAt.getTime() <= this.now.getTime()
  }

  // Active hold: unexpired HELD or PAYMENT_PENDING (spec definitions, A3).
  private isActiveHold(seat: SeatRecord): boolean {
    return seat.status === 'PAYMENT_PENDING' || (seat.status === 'HELD' && !this.isExpired(seat))
  }
}

export function makeSeat(overrides: Partial<SeatRecord> = {}): SeatRecord {
  return {
    id: 'seat-1',
    flightId: 'flight-1',
    label: '1A',
    row: 1,
    column: 'A',
    status: 'AVAILABLE',
    holderId: null,
    holdExpiresAt: null,
    activeBookingId: null,
    ...overrides
  }
}
