import { LEGEND } from '@/app/_lib/seat-view-model'
import { SEAT_SURFACE } from './seat-visual-styles'

export function SeatLegend() {
  return (
    <ul aria-label="Leyenda de asientos" className="flex flex-wrap justify-center gap-x-6 gap-y-3 text-xs text-slate-400">
      {LEGEND.map(({ visual, label }) => (
        <li key={visual} className="flex items-center gap-2">
          <span
            aria-hidden
            className={`block size-5 rounded-t-md rounded-b-sm border ${SEAT_SURFACE[visual]}`}
          />
          {label}
        </li>
      ))}
    </ul>
  )
}
