'use client'

import { createContext, useContext } from 'react'

export type ToastTone = 'info' | 'success' | 'warning' | 'error'

export interface ToastInput {
  tone?: ToastTone
  title: string
  description?: string
  // One optional call to action, e.g. "Release seat".
  action?: { label: string; onClick: () => void }
  durationMs?: number
}

export interface ToastApi {
  toast: (input: ToastInput) => string
  dismiss: (id: string) => void
}

export const ToastContext = createContext<ToastApi | null>(null)

export function useToast(): ToastApi {
  const api = useContext(ToastContext)
  if (!api) throw new Error('useToast must be used inside <ToastProvider>')
  return api
}
