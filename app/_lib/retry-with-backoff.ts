export const BASE_DELAY_MS = 500
export const MAX_DELAY_MS = 8000
export const MAX_RETRIES = 4

// 500, 1000, 2000, 4000, then capped at 8000.
export function backoffDelay(attempt: number): number {
  return Math.min(BASE_DELAY_MS * 2 ** attempt, MAX_DELAY_MS)
}

// Only a fetch-level network failure (a TypeError without an HTTP status) is worth retrying.
// Domain failures arrive as `{ ok: false }` results and never reach this check.
export function isNetworkError(error: unknown): boolean {
  if (!(error instanceof TypeError)) return false
  const status = (error as { status?: unknown }).status
  return typeof status !== 'number'
}

export interface ConnectionWatcher {
  isOnline: () => boolean
  // Resolves as soon as the browser reports it is back online.
  whenOnline: () => Promise<void>
}

export interface RetryOptions {
  maxRetries?: number
  sleep?: (ms: number) => Promise<void>
  isRetryable?: (error: unknown) => boolean
  // When set, a retry that fails while offline waits for reconnection instead of backing off.
  waitForOnline?: ConnectionWatcher
  // Called once the connection is back and the retry is about to run (e.g. to refresh server data).
  onReconnect?: () => void
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export async function retryWithBackoff<T>(operation: () => Promise<T>, options: RetryOptions = {}): Promise<T> {
  const { maxRetries = MAX_RETRIES, sleep = defaultSleep, isRetryable = isNetworkError, waitForOnline, onReconnect } =
    options

  for (let attempt = 0; ; attempt += 1) {
    try {
      return await operation()
    } catch (error) {
      if (attempt >= maxRetries || !isRetryable(error)) throw error
      if (waitForOnline && !waitForOnline.isOnline()) {
        await waitForOnline.whenOnline()
        onReconnect?.()
      } else {
        await sleep(backoffDelay(attempt))
      }
    }
  }
}
