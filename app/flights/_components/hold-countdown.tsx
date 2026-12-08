'use client'

import { useEffect, useRef, useState } from 'react'
import { createCountdown, formatCountdown, remainingSeconds } from '@/app/_lib/countdown'

interface HoldCountdownProps {
  holdExpiresAt: string
  serverNow: string
  onExpire: () => void
  // The seat dock shows only the clock on a phone and the full timer from lg.
  placement?: 'page' | 'dock'
}

const LOW_SECONDS = 60

export function HoldCountdown({ holdExpiresAt, serverNow, onExpire, placement = 'page' }: HoldCountdownProps) {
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
    seconds === LOW_SECONDS ? 'Queda un minuto de tu reserva' : seconds === 10 ? 'Quedan diez segundos' : ''

  const dock = placement === 'dock'

  return (
    <div role="timer" aria-label="Tiempo restante de tu reserva" className={dock ? 'text-right lg:text-left' : undefined}>
      <p
        className={`font-mono tabular-nums transition-colors duration-300 ${dock ? 'text-2xl leading-none lg:text-5xl' : 'text-4xl sm:text-5xl'} ${low ? 'text-rose-300' : 'text-white'}`}
      >
        {formatCountdown(seconds)}
      </p>
      <div aria-hidden className={`mt-4 h-1 overflow-hidden rounded-full bg-white/10 ${dock ? 'hidden lg:block' : ''}`}>
        <div
          className={`h-full origin-left rounded-full transition-[transform,background-color] duration-1000 ease-linear ${low ? 'bg-rose-300' : 'bg-sodium'}`}
          style={{ transform: `scaleX(${total === 0 ? 0 : seconds / total})` }}
        />
      </div>
      <p className={`mt-3 text-sm text-slate-400 ${dock ? 'hidden lg:block' : ''}`}>
        {expired ? 'La reserva expiró' : 'para completar tu reserva'}
      </p>
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </div>
  )
}
