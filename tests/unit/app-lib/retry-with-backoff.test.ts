import { describe, expect, test } from 'bun:test'
import { backoffDelay, retryWithBackoff } from '@/app/_lib/retry-with-backoff'

const networkError = () => new TypeError('Failed to fetch')

function recordingSleep() {
  const delays: number[] = []
  return { delays, sleep: async (ms: number) => void delays.push(ms) }
}

describe('backoffDelay', () => {
  test('doubles from 500ms and caps at 8000ms', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map((attempt) => backoffDelay(attempt))).toEqual([
      500, 1000, 2000, 4000, 8000, 8000, 8000
    ])
  })
})

describe('retryWithBackoff', () => {
  test('returns immediately on success without sleeping', async () => {
    const { delays, sleep } = recordingSleep()
    const result = await retryWithBackoff(async () => 'ok', { sleep })
    expect(result).toBe('ok')
    expect(delays).toEqual([])
  })

  test('retries network TypeErrors with 500, 1000, 2000, 4000 delays then succeeds', async () => {
    const { delays, sleep } = recordingSleep()
    let calls = 0
    const result = await retryWithBackoff(
      async () => {
        calls += 1
        if (calls <= 4) throw networkError()
        return 'ok'
      },
      { sleep }
    )
    expect(result).toBe('ok')
    expect(calls).toBe(5)
    expect(delays).toEqual([500, 1000, 2000, 4000])
  })

  test('stops after 4 retries and rethrows the last network error', async () => {
    const { delays, sleep } = recordingSleep()
    let calls = 0
    const promise = retryWithBackoff(
      async () => {
        calls += 1
        throw networkError()
      },
      { sleep }
    )
    await expect(promise).rejects.toBeInstanceOf(TypeError)
    expect(calls).toBe(5)
    expect(delays).toHaveLength(4)
  })

  test('does not retry non-network errors', async () => {
    const { delays, sleep } = recordingSleep()
    let calls = 0
    const promise = retryWithBackoff(
      async () => {
        calls += 1
        throw new Error('boom')
      },
      { sleep }
    )
    await expect(promise).rejects.toThrow('boom')
    expect(calls).toBe(1)
    expect(delays).toEqual([])
  })

  test('does not retry domain failure results (they are returned, not thrown)', async () => {
    const { delays, sleep } = recordingSleep()
    let calls = 0
    const result = await retryWithBackoff(
      async () => {
        calls += 1
        return { ok: false as const, code: 'SEAT_UNAVAILABLE' }
      },
      { sleep }
    )
    expect(result).toEqual({ ok: false, code: 'SEAT_UNAVAILABLE' })
    expect(calls).toBe(1)
    expect(delays).toEqual([])
  })

  test('does not retry HTTP 4xx errors even if they carry a status', async () => {
    const { sleep } = recordingSleep()
    let calls = 0
    const error = Object.assign(new TypeError('bad request'), { status: 400 })
    const promise = retryWithBackoff(
      async () => {
        calls += 1
        throw error
      },
      { sleep }
    )
    await expect(promise).rejects.toBe(error)
    expect(calls).toBe(1)
  })

  test('honours a custom retry budget', async () => {
    const { delays, sleep } = recordingSleep()
    let calls = 0
    const promise = retryWithBackoff(
      async () => {
        calls += 1
        throw networkError()
      },
      { sleep, maxRetries: 2 }
    )
    await expect(promise).rejects.toBeInstanceOf(TypeError)
    expect(calls).toBe(3)
    expect(delays).toEqual([500, 1000])
  })
})
