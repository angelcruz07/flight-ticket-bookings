import type { FlightDTO } from '@/src/flights/interface-adapters/flight.dto'
import { formatDate, formatDuration, formatPrice, formatTime } from '../_lib/format'

export function FlightHeader({ flight }: { flight: FlightDTO }) {
  return (
    <section className="glass-panel rounded-3xl p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-xs uppercase tracking-widest text-slate-500">
        <span className="rounded bg-white/5 px-2 py-0.5 text-sodium">{flight.code}</span>
        <span>{formatDate(flight.departsAt)} &middot; times in UTC</span>
      </div>
      <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        <div>
          <p className="font-mono text-4xl text-white sm:text-5xl">{formatTime(flight.departsAt)}</p>
          <p className="mt-1 text-slate-400">{flight.origin}</p>
        </div>
        <div className="flex flex-col items-center gap-2 text-slate-500">
          <span className="font-mono text-xs uppercase tracking-widest">
            {formatDuration(flight.departsAt, flight.arrivesAt)}
          </span>
          <span aria-hidden className="h-px w-20 bg-gradient-to-r from-transparent via-sodium/60 to-transparent sm:w-40" />
        </div>
        <div className="text-right">
          <p className="font-mono text-4xl text-white sm:text-5xl">{formatTime(flight.arrivesAt)}</p>
          <p className="mt-1 text-slate-400">{flight.destination}</p>
        </div>
      </div>
      <p className="mt-8 border-t border-white/10 pt-6 text-sm text-slate-400">
        Fare per seat{' '}
        <span className="ml-2 text-lg font-semibold text-sodium-soft">
          {formatPrice(flight.priceCents, flight.currency)}
        </span>
      </p>
    </section>
  )
}
