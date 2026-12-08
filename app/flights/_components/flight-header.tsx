import type { FlightDTO } from '@/src/flights/interface-adapters/flight.dto'
import { formatDate, formatDuration, formatPrice, formatTime } from '../_lib/format'

export function FlightHeader({ flight }: { flight: FlightDTO }) {
  return (
    <section className="glass-panel rounded-3xl p-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 font-mono text-[11px] uppercase tracking-widest text-slate-500 sm:text-xs">
        <span className="rounded bg-white/5 px-2 py-0.5 text-sodium">{flight.code}</span>
        <span className="text-pretty">{formatDate(flight.departsAt)} &middot; horarios en UTC</span>
      </div>
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:mt-8 sm:gap-4">
        <div className="min-w-0">
          <p className="font-mono text-3xl text-white tabular-nums min-[420px]:text-4xl sm:text-5xl">
            {formatTime(flight.departsAt)}
          </p>
          <p className="mt-1 truncate text-sm text-slate-400 sm:text-base">{flight.origin}</p>
        </div>
        <div className="flex w-14 flex-col items-center gap-1.5 text-slate-500 min-[420px]:w-20 sm:w-auto sm:gap-2">
          <span className="text-center font-mono text-[10px] uppercase tracking-widest sm:text-xs">
            {formatDuration(flight.departsAt, flight.arrivesAt)}
          </span>
          <span aria-hidden className="h-px w-full bg-gradient-to-r from-transparent via-sodium/60 to-transparent sm:w-40" />
        </div>
        <div className="min-w-0 text-right">
          <p className="font-mono text-3xl text-white tabular-nums min-[420px]:text-4xl sm:text-5xl">
            {formatTime(flight.arrivesAt)}
          </p>
          <p className="mt-1 truncate text-sm text-slate-400 sm:text-base">{flight.destination}</p>
        </div>
      </div>
      <p className="mt-6 flex flex-wrap items-baseline gap-x-2 border-t border-white/10 pt-4 text-sm text-slate-400 sm:mt-8 sm:pt-6">
        Tarifa por asiento
        <span className="text-lg font-semibold text-sodium-soft">{formatPrice(flight.priceCents, flight.currency)}</span>
      </p>
    </section>
  )
}
