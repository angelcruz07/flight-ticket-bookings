import Link from 'next/link'
import type { FlightDTO } from '@/src/flights/interface-adapters/flight.dto'
import { formatDate, formatDuration, formatPrice, formatTime } from '../_lib/format'

export function FlightCard({ flight }: { flight: FlightDTO }) {
  return (
    <Link
      href={`/flights/${flight.id}`}
      className="glass-panel group grid items-center gap-6 rounded-2xl p-6 transition-colors hover:border-sodium/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium sm:grid-cols-[1fr_auto]"
    >
      <div>
        <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-slate-500">
          <span className="rounded bg-white/5 px-2 py-0.5 text-sodium">{flight.code}</span>
          <span>{formatDate(flight.departsAt)}</span>
        </div>
        <div className="mt-4 flex items-center gap-4">
          <div>
            <p className="font-mono text-2xl text-white">{formatTime(flight.departsAt)}</p>
            <p className="text-sm text-slate-400">{flight.origin}</p>
          </div>
          <div className="flex min-w-16 flex-1 flex-col items-center gap-1 text-slate-500">
            <span className="font-mono text-[11px] uppercase tracking-widest">
              {formatDuration(flight.departsAt, flight.arrivesAt)}
            </span>
            <span aria-hidden className="h-px w-full bg-gradient-to-r from-transparent via-slate-600 to-transparent" />
          </div>
          <div className="text-right">
            <p className="font-mono text-2xl text-white">{formatTime(flight.arrivesAt)}</p>
            <p className="text-sm text-slate-400">{flight.destination}</p>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-6 sm:flex-col sm:items-end">
        <div className="text-right">
          <p className="font-mono text-[11px] uppercase tracking-widest text-slate-500">From</p>
          <p className="text-2xl font-semibold text-sodium-soft">{formatPrice(flight.priceCents, flight.currency)}</p>
        </div>
        <span className="font-mono text-xs uppercase tracking-widest text-slate-400 transition-colors group-hover:text-sodium">
          Select seat &rarr;
        </span>
      </div>
    </Link>
  )
}
