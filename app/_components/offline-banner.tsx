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
    <div className="page-gutter pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-50 flex justify-center">
      <p
        role="status"
        aria-live="polite"
        className="banner-card glass-panel pointer-events-auto flex max-w-lg items-start gap-3 rounded-2xl bg-ink-raised/90 py-2.5 pr-4 pl-3.5 text-left text-sm text-slate-200 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.7),inset_0_1px_0_rgb(255_255_255/0.08)] sm:items-center sm:rounded-full"
      >
        <span aria-hidden className={`relative mt-1.5 flex size-2.5 shrink-0 sm:mt-0 ${offline ? 'text-sodium' : 'text-signal'}`}>
          {offline ? <span className="absolute inset-0 animate-ping rounded-full bg-current opacity-60" /> : null}
          <span className="relative size-2.5 rounded-full bg-current" />
        </span>
        {offline ? (
          <span className="min-w-0 text-pretty">
            <strong className="font-medium text-white">Estás sin conexión.</strong>{' '}
            <span className="text-slate-400">Los cambios de asiento están en pausa hasta que vuelva la conexión.</span>
          </span>
        ) : (
          <strong className="font-medium text-white">Conexión restablecida. Sincronizando asientos.</strong>
        )}
      </p>
    </div>
  )
}
