import { describe, expect, test } from 'bun:test'
import { getSeatMapUseCase } from '@/src/booking/application/use-cases/get-seat-map.use-case'
import { holdSeatUseCase } from '@/src/booking/application/use-cases/hold-seat.use-case'
import { releaseHoldUseCase } from '@/src/booking/application/use-cases/release-hold.use-case'
import { getSeatMapController } from '@/src/booking/interface-adapters/controllers/get-seat-map.controller'
import { holdSeatController } from '@/src/booking/interface-adapters/controllers/hold-seat.controller'
import { releaseHoldController } from '@/src/booking/interface-adapters/controllers/release-hold.controller'
import { FakeCurrentUser } from '../../fakes/fake-current-user'
import { FakeSeatInventory, makeSeat } from '../../fakes/fake-seat-inventory'

const NOW = new Date('2027-01-01T10:00:00Z')
const SEAT_ID = 'cmpa1b2c3d4e5f6g7h8i9j0k1'
const OTHER_SEAT_ID = 'cmpz9y8x7w6v5u4t3s2r1q0p9'
const FLIGHT_ID = 'cmpf1b2c3d4e5f6g7h8i9j0k1'

function setup(userId: string | null = 'user-a') {
  const inventory = new FakeSeatInventory(
    [
      makeSeat({ id: SEAT_ID, flightId: FLIGHT_ID }),
      makeSeat({ id: OTHER_SEAT_ID, flightId: FLIGHT_ID, label: '1B', column: 'B' })
    ],
    NOW
  )
  const user = new FakeCurrentUser(userId)
  return {
    inventory,
    hold: holdSeatController(holdSeatUseCase(user, inventory, { holdSeconds: 300 })),
    release: releaseHoldController(releaseHoldUseCase(user, inventory)),
    seatMap: getSeatMapController(getSeatMapUseCase(user, inventory))
  }
}

describe('holdSeatController', () => {
  test('returns a plain DTO with ISO expiry', async () => {
    const { hold } = setup()

    const result = await hold({ seatId: SEAT_ID })

    expect(result).toEqual({
      ok: true,
      data: { seatId: SEAT_ID, bookingId: 'booking-1', holdExpiresAt: '2027-01-01T10:05:00.000Z' }
    })
  })

  test.each([[{ seatId: 'not a cuid!' }], [{}]])('rejects invalid input %p as a result object', async (input) => {
    const { hold, inventory } = setup()

    expect(await hold(input)).toEqual({ ok: false, code: 'INVALID_INPUT' })
    expect(inventory.bookings).toHaveLength(0)
  })

  test('maps domain errors to result codes instead of throwing', async () => {
    const { hold } = setup()
    await hold({ seatId: SEAT_ID })

    expect(await hold({ seatId: OTHER_SEAT_ID })).toEqual({ ok: false, code: 'ACTIVE_HOLD_EXISTS' })
  })

  test('holds for a caller without a session by creating a guest', async () => {
    const { hold, inventory } = setup(null)

    expect(await hold({ seatId: SEAT_ID })).toMatchObject({ ok: true, data: { seatId: SEAT_ID } })
    expect(inventory.seat(SEAT_ID).holderId).toBe('guest-1')
  })

  test('maps an unavailable seat to SEAT_UNAVAILABLE', async () => {
    const { hold, inventory } = setup()
    inventory.seat(SEAT_ID).status = 'SOLD'

    expect(await hold({ seatId: SEAT_ID })).toEqual({ ok: false, code: 'SEAT_UNAVAILABLE' })
  })

  test('rethrows unexpected errors', async () => {
    const controller = holdSeatController(async () => {
      throw new Error('boom')
    })

    await expect(controller({ seatId: SEAT_ID })).rejects.toThrow('boom')
  })
})

describe('releaseHoldController', () => {
  test('releases an own hold', async () => {
    const { hold, release } = setup()
    await hold({ seatId: SEAT_ID })

    expect(await release({ seatId: SEAT_ID })).toEqual({ ok: true, data: null })
  })

  test('maps a non-releasable seat and invalid input to result codes', async () => {
    const { release } = setup()

    expect(await release({ seatId: SEAT_ID })).toEqual({ ok: false, code: 'HOLD_NOT_RELEASABLE' })
    expect(await release({ seatId: 'nope' })).toEqual({ ok: false, code: 'INVALID_INPUT' })
  })
})

describe('getSeatMapController', () => {
  test('returns plain DTOs with ISO dates', async () => {
    const { hold, seatMap } = setup()
    await hold({ seatId: SEAT_ID })

    const result = await seatMap({ flightId: FLIGHT_ID })

    expect(result).toMatchObject({ ok: true, data: { serverNow: '2027-01-01T10:00:00.000Z' } })
    if (!result.ok) throw new Error('expected ok')
    expect(result.data.seats.find((seat) => seat.id === SEAT_ID)).toEqual({
      id: SEAT_ID,
      label: '1A',
      row: 1,
      column: 'A',
      state: 'mine',
      holdExpiresAt: '2027-01-01T10:05:00.000Z',
      bookingId: 'booking-1'
    })
  })

  test('rejects an invalid flight id as a result object', async () => {
    expect(await setup().seatMap({ flightId: 'nope' })).toEqual({ ok: false, code: 'INVALID_INPUT' })
  })
})
