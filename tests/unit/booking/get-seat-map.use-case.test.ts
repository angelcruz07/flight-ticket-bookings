import { describe, expect, test } from 'bun:test'
import { getSeatMapUseCase } from '@/src/booking/application/use-cases/get-seat-map.use-case'
import type { ISeatInventoryRepository } from '@/src/booking/application/repositories/seat-inventory.repository.interface'
import { FakeCurrentUser } from '../../fakes/fake-current-user'
import { FakeSeatInventory, makeSeat } from '../../fakes/fake-seat-inventory'

const NOW = new Date('2027-01-01T10:00:00Z')
const future = new Date(NOW.getTime() + 60_000)
const past = new Date(NOW.getTime() - 1000)

function setup(userId: string | null = 'user-a') {
  const inventory = new FakeSeatInventory(
    [
      makeSeat({ id: 'available', label: '1A' }),
      makeSeat({ id: 'expired', label: '1B', status: 'HELD', holderId: 'user-b', holdExpiresAt: past }),
      makeSeat({ id: 'held-other', label: '1C', status: 'HELD', holderId: 'user-b', holdExpiresAt: future }),
      makeSeat({ id: 'held-mine', label: '1D', status: 'HELD', holderId: 'user-a', holdExpiresAt: future }),
      makeSeat({ id: 'pending-other', label: '1E', status: 'PAYMENT_PENDING', holderId: 'user-b' }),
      makeSeat({ id: 'pending-mine', label: '1F', status: 'PAYMENT_PENDING', holderId: 'user-a' }),
      makeSeat({ id: 'sold', label: '2A', status: 'SOLD', holderId: 'user-b' })
    ],
    NOW
  )
  return { inventory, getSeatMap: getSeatMapUseCase(new FakeCurrentUser(userId), inventory) }
}

const states = (seats: { id: string; state: string }[]) => Object.fromEntries(seats.map((s) => [s.id, s.state]))

describe('getSeatMapUseCase', () => {
  test('resolves each seat state against the database clock', async () => {
    const { getSeatMap } = setup()

    const { seats, serverNow } = await getSeatMap('flight-1')

    expect(serverNow).toEqual(NOW)
    expect(states(seats)).toEqual({
      available: 'available',
      expired: 'available',
      'held-other': 'held',
      'held-mine': 'mine',
      'pending-other': 'pending',
      'pending-mine': 'mine',
      sold: 'sold'
    })
  })

  test('exposes the booking id only on the current user own active seat', async () => {
    const { inventory, getSeatMap } = setup()
    inventory.seat('held-mine').activeBookingId = 'booking-mine'
    inventory.seat('held-other').activeBookingId = 'booking-other'

    const { seats } = await getSeatMap('flight-1')

    const bookingIds = Object.fromEntries(seats.map((s) => [s.id, s.bookingId]))
    expect(bookingIds['held-mine']).toBe('booking-mine')
    expect(bookingIds['held-other']).toBeNull()
    expect(bookingIds.available).toBeNull()
  })

  test('exposes the expiry only for the current user own HELD seat', async () => {
    const { getSeatMap } = setup()

    const { seats } = await getSeatMap('flight-1')

    const expiries = Object.fromEntries(seats.map((s) => [s.id, s.holdExpiresAt]))
    expect(expiries['held-mine']).toEqual(future)
    expect(expiries['held-other']).toBeNull()
    expect(expiries.expired).toBeNull()
    expect(expiries['pending-mine']).toBeNull()
  })

  test('works for anonymous users, who never get a mine seat', async () => {
    const { getSeatMap } = setup(null)

    const { seats } = await getSeatMap('flight-1')

    expect(seats.some((seat) => seat.state === 'mine')).toBe(false)
    expect(states(seats)['held-mine']).toBe('held')
  })

  test('reads from the repository on every call, never from a cache', async () => {
    let calls = 0
    const inventory = new FakeSeatInventory([makeSeat()], NOW)
    const counting: ISeatInventoryRepository = {
      hold: inventory.hold.bind(inventory),
      release: inventory.release.bind(inventory),
      markPaymentPending: inventory.markPaymentPending.bind(inventory),
      revertPayment: inventory.revertPayment.bind(inventory),
      getSeatMap: (flightId) => {
        calls++
        return inventory.getSeatMap(flightId)
      }
    }
    const getSeatMap = getSeatMapUseCase(new FakeCurrentUser('user-a'), counting)

    await getSeatMap('flight-1')
    await getSeatMap('flight-1')

    expect(calls).toBe(2)
  })
})
