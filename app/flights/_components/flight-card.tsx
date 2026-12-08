import Link from 'next/link'
import type { FlightDTO } from '@/src/flights/interface-adapters/flight.dto'
import { formatDate, formatDuration, formatPrice, formatTime } from '../_lib/format'

export function FlightCard({ flight }: { flight: FlightDTO }) {
  return (
    <Link
      href={`/flights/${flight.id}`}
      className="glass-panel group grid items-center gap-4 rounded-2xl p-4 transition-colors hover:border-sodium/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium sm:grid-cols-[1fr_auto] sm:gap-6 sm:p-6"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-widest text-slate-500 sm:text-xs">
          <span className="rounded bg-white/5 px-2 py-0.5 text-sodium">{flight.code}</span>
          <span>{formatDate(flight.departsAt)}</span>
        </div>
        <div className="mt-4 flex items-center gap-2 sm:gap-4">
          <div className="min-w-0">
            <p className="font-mono text-xl text-white tabular-nums sm:text-2xl">{formatTime(flight.departsAt)}</p>
            <p className="truncate text-sm text-slate-400">{flight.origin}</p>
          </div>
          <div className="flex min-w-12 flex-1 flex-col items-center gap-1 text-slate-500">
            <span className="font-mono text-[10px] uppercase tracking-widest sm:text-[11px]">
              {formatDuration(flight.departsAt, flight.arrivesAt)}
            </span>
            <span aria-hidden className="h-px w-full bg-gradient-to-r from-transparent via-slate-600 to-transparent" />
          </div>
          <div className="min-w-0 text-right">
            <p className="font-mono text-xl text-white tabular-nums sm:text-2xl">{formatTime(flight.arrivesAt)}</p>
            <p className="truncate text-sm text-slate-400">{flight.destination}</p>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4 sm:flex-col sm:items-end sm:gap-6 sm:border-0 sm:pt-0">
        <div className="text-left sm:text-right">
          <p className="font-mono text-[11px] uppercase tracking-widest text-slate-500">Desde</p>
          <p className="text-xl font-semibold text-sodium-soft sm:text-2xl">{formatPrice(flight.priceCents, flight.currency)}</p>
        </div>
        <span className="font-mono text-xs uppercase tracking-widest text-slate-400 transition-colors group-hover:text-sodium">
          Elegir asiento &rarr;
        </span>
      </div>
    </Link>
  )
}
