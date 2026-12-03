import type { SeatVisual } from '@/app/_lib/seat-view-model'

// Shared by the seat buttons and the legend so both always describe the same thing.
// Color is never the only signal: mine shows a check, held a hatch pattern and a lock, sold a cross.
export const SEAT_SURFACE: Record<SeatVisual, string> = {
  available: 'border-white/15 bg-white/[0.05] text-slate-200',
  mine: 'border-sodium bg-sodium text-ink shadow-[0_0_26px_-6px_rgb(245_165_36/0.75)]',
  held: 'seat-hatch border-white/10 text-slate-500',
  sold: 'border-transparent bg-black/40 text-slate-600'
}

// Only pressable seats lift on hover.
export const SEAT_HOVER = 'hover:-translate-y-0.5 hover:border-sodium/70 hover:bg-sodium/10 hover:text-sodium-soft'
