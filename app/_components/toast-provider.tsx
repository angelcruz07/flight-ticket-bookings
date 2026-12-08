'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ToastCard } from './toast-card'
import { ToastContext, type ToastApi, type ToastInput } from './toast-context'

type ActiveToast = ToastInput & { id: string; leaving: boolean }

const DEFAULT_DURATION_MS = 5000
const ACTION_DURATION_MS = 9000
const EXIT_MS = 160
const MAX_VISIBLE = 4

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ActiveToast[]>([])
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const counter = useRef(0)

  const clearTimer = useCallback((id: string) => {
    const timer = timers.current.get(id)
    if (timer) clearTimeout(timer)
    timers.current.delete(id)
  }, [])

  const remove = useCallback(
    (id: string) => {
      clearTimer(id)
      setToasts((current) => current.filter((item) => item.id !== id))
    },
    [clearTimer]
  )

  const dismiss = useCallback(
    (id: string) => {
      clearTimer(id)
      setToasts((current) => current.map((item) => (item.id === id ? { ...item, leaving: true } : item)))
      timers.current.set(id, setTimeout(() => remove(id), EXIT_MS))
    },
    [clearTimer, remove]
  )

  const schedule = useCallback(
    (id: string, durationMs: number) => {
      clearTimer(id)
      timers.current.set(id, setTimeout(() => dismiss(id), durationMs))
    },
    [clearTimer, dismiss]
  )

  const toast = useCallback(
    (input: ToastInput) => {
      counter.current += 1
      const id = `toast-${counter.current}`
      setToasts((current) => [...current, { ...input, id, leaving: false }].slice(-MAX_VISIBLE))
      schedule(id, input.durationMs ?? (input.action ? ACTION_DURATION_MS : DEFAULT_DURATION_MS))
      return id
    },
    [schedule]
  )

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach((timer) => clearTimeout(timer))
  }, [])

  const api = useMemo<ToastApi>(() => ({ toast, dismiss }), [toast, dismiss])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ol
        aria-label="Avisos"
        className="pointer-events-none fixed top-[max(0.75rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] left-[max(1rem,env(safe-area-inset-left))] z-50 mx-auto flex max-w-sm flex-col gap-3 lg:top-auto lg:right-6 lg:bottom-6 lg:left-auto lg:mx-0 lg:w-96"
      >
        {toasts.map((item) => (
          <ToastCard
            key={item.id}
            toast={item}
            leaving={item.leaving}
            onDismiss={() => dismiss(item.id)}
            onPause={() => clearTimer(item.id)}
            onResume={() => schedule(item.id, DEFAULT_DURATION_MS)}
          />
        ))}
      </ol>
    </ToastContext.Provider>
  )
}
