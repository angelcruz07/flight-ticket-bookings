'use client'

import { CheckCircleIcon, InfoIcon, WarningCircleIcon, WarningIcon, XIcon } from '@phosphor-icons/react'
import type { ToastInput, ToastTone } from './toast-context'

const TONE: Record<ToastTone, { icon: typeof InfoIcon; accent: string }> = {
  info: { icon: InfoIcon, accent: 'text-slate-300' },
  success: { icon: CheckCircleIcon, accent: 'text-signal' },
  warning: { icon: WarningIcon, accent: 'text-sodium' },
  error: { icon: WarningCircleIcon, accent: 'text-rose-300' }
}

export interface ToastCardProps {
  toast: ToastInput & { id: string }
  leaving: boolean
  onDismiss: () => void
  onPause: () => void
  onResume: () => void
}

export function ToastCard({ toast, leaving, onDismiss, onPause, onResume }: ToastCardProps) {
  const tone = TONE[toast.tone ?? 'info']
  const Icon = tone.icon

  return (
    <li
      data-leaving={leaving}
      role={toast.tone === 'error' ? 'alert' : 'status'}
      onMouseEnter={onPause}
      onMouseLeave={onResume}
      onFocus={onPause}
      onBlur={onResume}
      className="toast-card glass-panel pointer-events-auto flex w-full items-start gap-3 rounded-2xl bg-ink-raised/90 p-4 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.7),inset_0_1px_0_rgb(255_255_255/0.08)]"
    >
      <Icon aria-hidden weight="duotone" size={22} className={`mt-0.5 shrink-0 ${tone.accent}`} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-white">{toast.title}</p>
        {toast.description ? <p className="mt-1 text-sm text-slate-400">{toast.description}</p> : null}
        {toast.action ? (
          <button
            type="button"
            onClick={() => {
              toast.action?.onClick()
              onDismiss()
            }}
            className="press mt-3 rounded-full bg-sodium px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-sodium-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium"
          >
            {toast.action.label}
          </button>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="press -m-1 rounded-full p-1.5 text-slate-500 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-sodium"
      >
        <XIcon aria-hidden size={16} />
      </button>
    </li>
  )
}
