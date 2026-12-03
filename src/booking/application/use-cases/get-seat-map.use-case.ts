import type { ISeatInventoryRepository } from '@/src/booking/application/repositories/seat-inventory.repository.interface'
import type { ICurrentUserProvider } from '@/src/booking/application/services/current-user.interface'
import type { SeatMap, SeatRecord, SeatView, SeatViewState } from '@/src/booking/entities/models/seat'

export type IGetSeatMapUseCase = ReturnType<typeof getSeatMapUseCase>

// Anonymous users may view the map; they just never own a seat.
export const getSeatMapUseCase =
  (currentUser: ICurrentUserProvider, inventory: ISeatInventoryRepository) =>
  async (flightId: string): Promise<SeatMap> => {
    const [userId, { seats, dbNow }] = await Promise.all([currentUser.getUserId(), inventory.getSeatMap(flightId)])

    return { seats: seats.map((seat) => toSeatView(seat, userId, dbNow)), serverNow: dbNow }
  }

function toSeatView(seat: SeatRecord, userId: string | null, dbNow: Date): SeatView {
  const view = { id: seat.id, label: seat.label, row: seat.row, column: seat.column }
  const mine = userId !== null && seat.holderId === userId

  let state: SeatViewState
  switch (seat.status) {
    case 'SOLD':
      state = 'sold'
      break
    case 'PAYMENT_PENDING':
      state = mine ? 'mine' : 'pending'
      break
    case 'HELD': {
      // Lazy expiry: an expired hold reads as available.
      const expired = seat.holdExpiresAt === null || seat.holdExpiresAt.getTime() <= dbNow.getTime()
      state = expired ? 'available' : mine ? 'mine' : 'held'
      break
    }
    default:
      state = 'available'
  }

  const showExpiry = state === 'mine' && seat.status === 'HELD'
  return {
    ...view,
    state,
    holdExpiresAt: showExpiry ? seat.holdExpiresAt : null,
    bookingId: state === 'mine' ? seat.activeBookingId : null
  }
}
