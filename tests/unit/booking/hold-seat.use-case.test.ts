import { describe, expect, test } from 'bun:test'
import { holdSeatUseCase } from '@/src/booking/application/use-cases/hold-seat.use-case'
import { ActiveHoldExistsError, SeatUnavailableError } from '@/src/booking/entities/errors/booking.errors'
import { FakeCurrentUser } from '../../fakes/fake-current-user'
import { FakeSeatInventory, makeSeat } from '../../fakes/fake-seat-inventory'

const HOLD_SECONDS = 300
const NOW = new Date('2027-01-01T10:00:00Z')

function setup(seats = [makeSeat({ id: 's1', label: '1A' }), makeSeat({ id: 's2', label: '1B', column: 'B' })]) {
  const inventory = new FakeSeatInventory(seats, NOW)
  const user = new FakeCurrentUser('user-a')
  const hold = holdSeatUseCase(user, inventory, { holdSeconds: HOLD_SECONDS })
  return { inventory, user, hold }
}

describe('holdSeatUseCase', () => {
  test('creates a guest for a caller without a session and holds the seat for them', async () => {
    const { inventory, user, hold } = setup()
    user.userId = null

    const result = await hold('s1')

    expect(user.guestsCreated).toBe(1)
    expect(result.seatId).toBe('s1')
    expect(inventory.seat('s1')).toMatchObject({ status: 'HELD', holderId: 'guest-1' })
  })

  test('reuses the existing session instead of creating a guest', async () => {
    const { user, hold } = setup()

    await hold('s1')

    expect(user.guestsCreated).toBe(0)
  })

  test('holds an available seat and returns seat id and expiry', async () => {
    const { inventory, hold } = setup()

    const result = await hold('s1')

    expect(result.seatId).toBe('s1')
    expect(result.holdExpiresAt).toEqual(new Date(NOW.getTime() + HOLD_SECONDS * 1000))
    expect(inventory.seat('s1')).toMatchObject({ status: 'HELD', holderId: 'user-a' })
    expect(inventory.bookings).toHaveLength(1)
  })

  test('rejects a seat actively held by another user and leaves it unchanged', async () => {
    const expiresAt = new Date(NOW.getTime() + 60_000)
    const { inventory, hold } = setup([
      makeSeat({ id: 's1', status: 'HELD', holderId: 'user-b', holdExpiresAt: expiresAt })
    ])

    await expect(hold('s1')).rejects.toBeInstanceOf(SeatUnavailableError)
    expect(inventory.seat('s1')).toMatchObject({ status: 'HELD', holderId: 'user-b', holdExpiresAt: expiresAt })
  })

  test('rejects a sold seat', async () => {
    const { hold } = setup([makeSeat({ id: 's1', status: 'SOLD', holderId: 'user-b' })])

    await expect(hold('s1')).rejects.toBeInstanceOf(SeatUnavailableError)
  })

  test('takes over an expired hold without any background job', async () => {
    const { inventory, hold } = setup([
      makeSeat({ id: 's1', status: 'HELD', holderId: 'user-b', holdExpiresAt: new Date(NOW.getTime() - 1000) })
    ])

    const result = await hold('s1')

    expect(result.seatId).toBe('s1')
    expect(inventory.seat('s1').holderId).toBe('user-a')
  })

  test('re-holding the same seat is idempotent and does not extend the expiry', async () => {
    const { inventory, hold } = setup()
    const first = await hold('s1')
    inventory.advance(100)

    const second = await hold('s1')

    expect(second.holdExpiresAt).toEqual(first.holdExpiresAt)
    expect(second.bookingId).toBe(first.bookingId)
    expect(inventory.bookings).toHaveLength(1)
  })

  test('blocks a second seat while a hold is active and leaves it available', async () => {
    const { inventory, hold } = setup()
    await hold('s1')

    await expect(hold('s2')).rejects.toBeInstanceOf(ActiveHoldExistsError)
    expect(inventory.seat('s2').status).toBe('AVAILABLE')
  })

  test('allows a second seat once the first hold has expired', async () => {
    const { inventory, hold } = setup()
    await hold('s1')
    inventory.advance(HOLD_SECONDS + 1)

    const result = await hold('s2')

    expect(result.seatId).toBe('s2')
  })

  test('a PAYMENT_PENDING seat counts as an active hold', async () => {
    const { hold } = setup([
      makeSeat({ id: 's1', status: 'PAYMENT_PENDING', holderId: 'user-a' }),
      makeSeat({ id: 's2', label: '1B', column: 'B' })
    ])

    await expect(hold('s2')).rejects.toBeInstanceOf(ActiveHoldExistsError)
  })
})
