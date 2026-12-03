// The hold expires on the database clock. The client only measures elapsed time since it received
// `serverNow`, so a wrong device clock or time zone cannot shift the countdown.
export function remainingSeconds(
  holdExpiresAt: string,
  serverNow: string,
  clientNowAtFetch: number,
  clientNow: number
): number {
  const elapsedMs = clientNow - clientNowAtFetch
  const remainingMs = Date.parse(holdExpiresAt) - (Date.parse(serverNow) + elapsedMs)
  return Math.max(0, Math.ceil(remainingMs / 1000))
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const minutes = String(Math.floor(safe / 60)).padStart(2, '0')
  const seconds = String(safe % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

export interface CountdownTick {
  seconds: number
  label: string
  expired: boolean
}

export interface CountdownOptions {
  holdExpiresAt: string
  serverNow: string
  clientNowAtFetch: number
  onExpire: () => void
}

export function createCountdown({ holdExpiresAt, serverNow, clientNowAtFetch, onExpire }: CountdownOptions) {
  let fired = false

  return {
    tick(clientNow: number): CountdownTick {
      const seconds = remainingSeconds(holdExpiresAt, serverNow, clientNowAtFetch, clientNow)
      const expired = seconds === 0
      if (expired && !fired) {
        fired = true
        onExpire()
      }
      return { seconds, label: formatCountdown(seconds), expired }
    }
  }
}
