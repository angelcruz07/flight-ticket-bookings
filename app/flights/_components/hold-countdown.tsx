'use client'

import { useEffect, useRef, useState } from 'react'
import { createCountdown, formatCountdown, remainingSeconds } from '@/app/_lib/countdown'

interface HoldCountdownProps {
  holdExpiresAt: string
  serverNow: string
  onExpire: () => void
}

const LOW_SECONDS = 60

export function HoldCountdown({ holdExpiresAt, serverNow, onExpire }: HoldCountdownProps) {
  // First paint (server and hydration) uses only server time, so both renders match.
  const initial = remainingSeconds(holdExpiresAt, serverNow, 0, 0)
  const [seconds, setSeconds] = useState(initial)
  const [total] = useState(initial)

  const onExpireRef = useRef(onExpire)
  useEffect(() => {
    onExpireRef.current = onExpire
  })

  useEffect(() => {
    // From here on only elapsed client time matters, so a wrong device clock cannot skew the timer.
    const countdown = createCountdown({
      holdExpiresAt,
      serverNow,
      clientNowAtFetch: Date.now(),
      onExpire: () => onExpireRef.current()
    })
    const tick = () => setSeconds(countdown.tick(Date.now()).seconds)

    const first = setTimeout(tick, 0)
    const interval = setInterval(tick, 1000)
    // Background tabs throttle timers; catch up as soon as the tab is visible again.
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearTimeout(first)
      clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [holdExpiresAt, serverNow])

  const expired = seconds === 0
  const low = seconds <= LOW_SECONDS
  const announcement =
    seconds === LOW_SECONDS ? 'One minute left on your hold' : seconds === 10 ? 'Ten seconds left' : ''

  return (
    <div role="timer" aria-label="Time left on your hold">
      <p
        className={`font-mono text-5xl tabular-nums transition-colors duration-300 ${low ? 'text-rose-300' : 'text-white'}`}
      >
        {formatCountdown(seconds)}
      </p>
      <div aria-hidden className="mt-4 h-1 overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full origin-left rounded-full transition-[transform,background-color] duration-1000 ease-linear ${low ? 'bg-rose-300' : 'bg-sodium'}`}
          style={{ transform: `scaleX(${total === 0 ? 0 : seconds / total})` }}
        />
      </div>
      <p className="mt-3 text-sm text-slate-400">{expired ? 'Hold expired' : 'left to complete your booking'}</p>
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </div>
  )
}
