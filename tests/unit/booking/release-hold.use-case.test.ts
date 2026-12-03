import { describe, expect, test } from 'bun:test'
import { UnauthenticatedError } from '@/src/auth/entities/errors/auth.errors'
import { holdSeatUseCase } from '@/src/booking/application/use-cases/hold-seat.use-case'
import { releaseHoldUseCase } from '@/src/booking/application/use-cases/release-hold.use-case'
import { HoldNotReleasableError } from '@/src/booking/entities/errors/booking.errors'
import { FakeCurrentUser } from '../../fakes/fake-current-user'
import { FakeSeatInventory, makeSeat } from '../../fakes/fake-seat-inventory'

const NOW = new Date('2027-01-01T10:00:00Z')

function setup(seats = [makeSeat({ id: 's1' }), makeSeat({ id: 's2', label: '1B', column: 'B' })]) {
  const inventory = new FakeSeatInventory(seats, NOW)
  const user = new FakeCurrentUser('user-a')
  return {
    inventory,
    user,
    hold: holdSeatUseCase(user, inventory, { holdSeconds: 300 }),
    release: releaseHoldUseCase(user, inventory)
  }
}

describe('releaseHoldUseCase', () => {
  test('releases the caller own HELD seat, clearing holder and expiry', async () => {
    const { inventory, hold, release } = setup()
    await hold('s1')

    await release('s1')

    expect(inventory.seat('s1')).toMatchObject({ status: 'AVAILABLE', holderId: null, holdExpiresAt: null })
  })

  test('lets the user hold another seat after releasing', async () => {
    const { hold, release } = setup()
    await hold('s1')
    await release('s1')

    const result = await hold('s2')

    expect(result.seatId).toBe('s2')
  })

  test('rejects releasing a seat held by someone else and leaves it unchanged', async () => {
    const { inventory, release } = setup([
      makeSeat({ id: 's1', status: 'HELD', holderId: 'user-b', holdExpiresAt: new Date(NOW.getTime() + 60_000) })
    ])

    await expect(release('s1')).rejects.toBeInstanceOf(HoldNotReleasableError)
    expect(inventory.seat('s1')).toMatchObject({ status: 'HELD', holderId: 'user-b' })
  })

  test('rejects releasing a PAYMENT_PENDING seat', async () => {
    const { inventory, release } = setup([makeSeat({ id: 's1', status: 'PAYMENT_PENDING', holderId: 'user-a' })])

    await expect(release('s1')).rejects.toBeInstanceOf(HoldNotReleasableError)
    expect(inventory.seat('s1').status).toBe('PAYMENT_PENDING')
  })

  test('rejects unauthenticated callers without touching state', async () => {
    const { inventory, user, hold, release } = setup()
    await hold('s1')
    user.userId = null

    await expect(release('s1')).rejects.toBeInstanceOf(UnauthenticatedError)
    expect(inventory.seat('s1').status).toBe('HELD')
  })
})
