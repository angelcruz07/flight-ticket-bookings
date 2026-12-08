import Link from 'next/link'
import { filterFlights } from '../_lib/filter-flights'
import { getCachedFlights } from '../_lib/get-cached-flights'
import { FlightCard } from './flight-card'
import { FlightSnapshotWriter } from './flight-snapshot-writer'

export async function FlightList({
  from = '',
  to = '',
  date = ''
}: {
  from?: string
  to?: string
  date?: string
}) {
  const flights = await getCachedFlights()
  const visible = filterFlights(flights, { from, to, date })

  if (flights.length === 0) {
    return (
      <p className="glass-panel rounded-2xl p-8 text-center text-slate-400">
        No hay salidas programadas por ahora. Vuelve pronto.
      </p>
    )
  }

  return (
    <>
      <FlightSnapshotWriter flights={flights} />
      {visible.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center">
          <p className="text-slate-300">
            Ninguna salida coincide con esa búsqueda.
          </p>
          <Link
            href="/flights"
            className="mt-4 inline-block font-mono text-xs uppercase tracking-widest text-sodium hover:text-sodium-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sodium">
            Ver todas las salidas
          </Link>
        </div>
      ) : (
        <ul className="grid gap-4">
          {visible.map((flight) => (
            <li key={flight.id}>
              <FlightCard flight={flight} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
