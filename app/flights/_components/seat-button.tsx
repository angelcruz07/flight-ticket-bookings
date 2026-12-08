'use client'

import { CheckIcon, LockSimpleIcon, XIcon } from '@phosphor-icons/react'
import type { SeatViewModel } from '@/app/_lib/seat-view-model'
import { SEAT_HOVER, SEAT_SURFACE } from './seat-visual-styles'

interface SeatButtonProps {
  label: string
  model: SeatViewModel
  // Offline or another request in flight: the seat keeps its look but cannot be pressed.
  disabled: boolean
  busy: boolean
  onPress: () => void
}

export function SeatButton({ label, model, disabled, busy, onPress }: SeatButtonProps) {
  const pressable = model.interactive && !disabled

  return (
    <button
      type="button"
      onClick={pressable ? onPress : undefined}
      aria-label={model.ariaLabel}
      aria-disabled={!pressable}
      aria-busy={busy}
      data-visual={model.visual}
      className={`press relative flex aspect-square w-full max-w-12 flex-col items-center justify-center gap-0.5 rounded-t-xl rounded-b-md border font-mono text-[10px] leading-none transition-[transform,border-color,background-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium sm:size-12 sm:max-w-none sm:text-xs ${SEAT_SURFACE[model.visual]} ${pressable ? 'cursor-pointer' : 'cursor-not-allowed'} ${pressable && model.visual === 'available' ? SEAT_HOVER : ''} ${model.interactive && !pressable ? 'opacity-50' : ''} ${busy ? 'animate-pulse' : ''}`}
    >
      <span>{label}</span>
      {model.visual === 'mine' ? <CheckIcon aria-hidden weight="bold" size={12} /> : null}
      {model.visual === 'held' ? <LockSimpleIcon aria-hidden weight="fill" size={11} /> : null}
      {model.visual === 'sold' ? <XIcon aria-hidden weight="bold" size={12} /> : null}
    </button>
  )
}
