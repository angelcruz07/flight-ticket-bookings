import { describe, expect, test } from 'bun:test'
import { retryWithBackoff } from '@/app/_lib/retry-with-backoff'

function controllableConnection(startOnline: boolean) {
  let online = startOnline
  const waiters: Array<() => void> = []
  return {
    isOnline: () => online,
    whenOnline: () => (online ? Promise.resolve() : new Promise<void>((resolve) => waiters.push(resolve))),
    goOnline() {
      online = true
      waiters.splice(0).forEach((resolve) => resolve())
    },
    pending: () => waiters.length
  }
}

describe('retryWithBackoff reconnect handling', () => {
  test('while offline, waits for the online event instead of sleeping, then retries at once and refreshes', async () => {
    const connection = controllableConnection(false)
    const sleeps: number[] = []
    let calls = 0
    let refreshed = 0

    const promise = retryWithBackoff(
      async () => {
        calls += 1
        if (calls === 1) throw new TypeError('Failed to fetch')
        return 'ok'
      },
      {
        sleep: async (ms) => void sleeps.push(ms),
        waitForOnline: connection,
        onReconnect: () => void (refreshed += 1)
      }
    )

    await Promise.resolve()
    await Promise.resolve()
    expect(calls).toBe(1)
    expect(connection.pending()).toBe(1)

    connection.goOnline()
    expect(await promise).toBe('ok')
    expect(calls).toBe(2)
    expect(sleeps).toEqual([])
    expect(refreshed).toBe(1)
  })

  test('while online, still backs off with sleep and does not refresh', async () => {
    const connection = controllableConnection(true)
    const sleeps: number[] = []
    let calls = 0
    let refreshed = 0

    const result = await retryWithBackoff(
      async () => {
        calls += 1
        if (calls === 1) throw new TypeError('Failed to fetch')
        return 'ok'
      },
      {
        sleep: async (ms) => void sleeps.push(ms),
        waitForOnline: connection,
        onReconnect: () => void (refreshed += 1)
      }
    )

    expect(result).toBe('ok')
    expect(sleeps).toEqual([500])
    expect(refreshed).toBe(0)
  })

  test('the attempt budget still applies across reconnects', async () => {
    const connection = controllableConnection(false)
    let calls = 0
    const promise = retryWithBackoff(
      async () => {
        calls += 1
        throw new TypeError('Failed to fetch')
      },
      { sleep: async () => {}, waitForOnline: connection, maxRetries: 1 }
    )
    await Promise.resolve()
    await Promise.resolve()
    connection.goOnline()
    await expect(promise).rejects.toBeInstanceOf(TypeError)
    expect(calls).toBe(2)
  })
})
