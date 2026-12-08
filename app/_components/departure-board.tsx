import Link from 'next/link'
import { cacheLife, cacheTag } from 'next/cache'
import { airportCode, airportName } from '@/app/_lib/airports'
import { formatPrice, formatTime } from '@/app/flights/_lib/format'
import { getCachedFlights } from '@/app/flights/_lib/get-cached-flights'

export async function DepartureBoard() {
  'use cache'
  cacheTag('flights')
  cacheLife('hours')

  const flights = await getCachedFlights()

  return (
    <section
      id="salidas"
      className="scroll-mt-24 border-t border-white/10 bg-ink-raised/50">
      <div className="page-gutter mx-auto w-full max-w-6xl py-16 sm:py-24">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-sodium">
          Tablero
        </p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance text-white sm:text-4xl">
          Próximas salidas
        </h2>
        <p className="mt-3 max-w-xl text-pretty text-slate-400">
          Elige una salida para ver la cabina y apartar tu asiento.
        </p>
        {flights.length === 0 ? (
          <p className="glass-panel mt-8 rounded-2xl p-8 text-center text-slate-400">
            No hay salidas programadas por ahora. Vuelve pronto.
          </p>
        ) : (
          <div className="mt-8 overflow-hidden rounded-3xl border border-white/10">
            <div className="hidden grid-cols-[5.5rem_1.4fr_1.4fr_4.5rem_4.5rem_auto] gap-4 bg-white/5 px-5 py-3 font-mono text-[10px] uppercase tracking-widest text-slate-500 sm:grid">
              <span>Vuelo</span>
              <span>Origen</span>
              <span>Destino</span>
              <span>Sale</span>
              <span>Llega</span>
              <span className="text-right">Tarifa</span>
            </div>
            <ul className="divide-y divide-white/10">
              {flights.map((flight) => (
                <li key={flight.id}>
                  <Link
                    href={`/flights/${flight.id}`}
                    className="grid gap-2 px-4 py-4 transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sodium sm:grid-cols-[5.5rem_1.4fr_1.4fr_4.5rem_4.5rem_auto] sm:items-center sm:gap-4 sm:px-5">
                    <span className="font-mono text-sm text-sodium">
                      {flight.code}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-mono text-sm text-white">
                        {airportCode(flight.origin)}
                      </span>
                      <span className="block truncate text-xs text-slate-500">
                        {airportName(flight.origin)}
                      </span>
                    </span>
                    <span className="min-w-0">
                      <span className="block font-mono text-sm text-white">
                        {airportCode(flight.destination)}
                      </span>
                      <span className="block truncate text-xs text-slate-500">
                        {airportName(flight.destination)}
                      </span>
                    </span>
                    <span className="font-mono text-sm text-white tabular-nums">
                      {formatTime(flight.departsAt)}
                    </span>
                    <span className="font-mono text-sm text-white tabular-nums">
                      {formatTime(flight.arrivesAt)}
                    </span>
                    <span className="font-semibold text-sodium-soft sm:text-right">
                      {formatPrice(flight.priceCents, flight.currency)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="mt-3 font-mono text-[11px] uppercase tracking-widest text-slate-500">
          Horarios en UTC
        </p>
      </div>
    </section>
  )
}
