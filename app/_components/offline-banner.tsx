'use client'

import { useEffect, useState } from 'react'
import { useOnlineStatus } from '../_lib/use-online-status'

type Phase = 'online' | 'offline' | 'restored'

const RESTORED_VISIBLE_MS = 2600

export function OfflineBanner() {
  const online = useOnlineStatus()
  const [phase, setPhase] = useState<Phase>('online')

  // Derived during render: going offline always shows the banner; coming back shows a brief confirmation.
  if (!online && phase !== 'offline') setPhase('offline')
  if (online && phase === 'offline') setPhase('restored')

  useEffect(() => {
    if (phase !== 'restored') return
    const timer = setTimeout(() => setPhase('online'), RESTORED_VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [phase])

  if (phase === 'online') return null

  const offline = phase === 'offline'

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-4">
      <p
        role="status"
        aria-live="polite"
        className="banner-card glass-panel pointer-events-auto flex items-center gap-3 rounded-full bg-ink-raised/90 py-2 pr-5 pl-4 text-sm text-slate-200 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.7),inset_0_1px_0_rgb(255_255_255/0.08)]"
      >
        <span aria-hidden className={`relative flex size-2.5 ${offline ? 'text-sodium' : 'text-signal'}`}>
          {offline ? <span className="absolute inset-0 animate-ping rounded-full bg-current opacity-60" /> : null}
          <span className="relative size-2.5 rounded-full bg-current" />
        </span>
        {offline ? (
          <span>
            <strong className="font-medium text-white">You are offline.</strong>{' '}
            <span className="text-slate-400">Seat changes are paused until the connection returns.</span>
          </span>
        ) : (
          <strong className="font-medium text-white">Back online. Syncing seats.</strong>
        )}
      </p>
    </div>
  )
}
