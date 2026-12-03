import { describe, expect, test } from 'bun:test'
import { createCountdown, formatCountdown, remainingSeconds } from '@/app/_lib/countdown'

const SERVER_NOW = '2027-03-01T10:00:00.000Z'
const EXPIRES = '2027-03-01T10:05:00.000Z'

describe('remainingSeconds', () => {
  test('is the full hold right after fetching', () => {
    expect(remainingSeconds(EXPIRES, SERVER_NOW, 1_000_000, 1_000_000)).toBe(300)
  })

  test('counts down with the client clock elapsed since the fetch', () => {
    expect(remainingSeconds(EXPIRES, SERVER_NOW, 1_000_000, 1_000_000 + 90_000)).toBe(210)
  })

  test('ignores client clock skew: only elapsed time matters, not the absolute client time', () => {
    const skewedFetchTime = Date.parse(SERVER_NOW) + 3 * 60 * 60 * 1000
    expect(remainingSeconds(EXPIRES, SERVER_NOW, skewedFetchTime, skewedFetchTime + 60_000)).toBe(240)
    const slowClock = Date.parse(SERVER_NOW) - 7 * 60 * 60 * 1000
    expect(remainingSeconds(EXPIRES, SERVER_NOW, slowClock, slowClock + 60_000)).toBe(240)
  })

  test('rounds partial seconds up and never goes negative', () => {
    expect(remainingSeconds(EXPIRES, SERVER_NOW, 0, 299_500)).toBe(1)
    expect(remainingSeconds(EXPIRES, SERVER_NOW, 0, 300_000)).toBe(0)
    expect(remainingSeconds(EXPIRES, SERVER_NOW, 0, 900_000)).toBe(0)
  })
})

describe('formatCountdown', () => {
  test('formats as MM:SS', () => {
    expect(formatCountdown(300)).toBe('05:00')
    expect(formatCountdown(65)).toBe('01:05')
    expect(formatCountdown(9)).toBe('00:09')
    expect(formatCountdown(0)).toBe('00:00')
  })

  test('clamps negative values', () => {
    expect(formatCountdown(-4)).toBe('00:00')
  })
})

describe('createCountdown', () => {
  test('ticks seconds and label without expiring early', () => {
    let expired = 0
    const countdown = createCountdown({
      holdExpiresAt: EXPIRES,
      serverNow: SERVER_NOW,
      clientNowAtFetch: 0,
      onExpire: () => void (expired += 1)
    })
    expect(countdown.tick(1_000)).toEqual({ seconds: 299, label: '04:59', expired: false })
    expect(expired).toBe(0)
  })

  test('calls onExpire exactly once when it reaches zero', () => {
    let expired = 0
    const countdown = createCountdown({
      holdExpiresAt: EXPIRES,
      serverNow: SERVER_NOW,
      clientNowAtFetch: 0,
      onExpire: () => void (expired += 1)
    })
    expect(countdown.tick(300_000)).toEqual({ seconds: 0, label: '00:00', expired: true })
    countdown.tick(301_000)
    countdown.tick(302_000)
    expect(expired).toBe(1)
  })

  test('an already expired hold fires onExpire on the first tick', () => {
    let expired = 0
    const countdown = createCountdown({
      holdExpiresAt: SERVER_NOW,
      serverNow: EXPIRES,
      clientNowAtFetch: 0,
      onExpire: () => void (expired += 1)
    })
    expect(countdown.tick(0).expired).toBe(true)
    expect(expired).toBe(1)
  })
})
