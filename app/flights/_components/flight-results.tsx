import Link from 'next/link'
import { airportName } from '@/app/_lib/airports'
import { formatDate } from '../_lib/format'
import { normalizeFlightQuery, readQueryValue } from '../_lib/filter-flights'
import { FlightList } from './flight-list'

function routeLabel(from: string, to: string, date: string): string {
  const origin = from ? airportName(from) : ''
  const destination = to ? airportName(to) : ''
  const places =
    origin && destination
      ? `${origin} → ${destination}`
      : origin
        ? `Desde ${origin}`
        : destination
          ? `Hacia ${destination}`
          : 'Cualquier ruta'
  const when = date ? formatDate(`${date}T00:00:00.000Z`) : ''
  return when ? `${places} · ${when}` : places
}

export async function FlightResults({
  searchParams
}: Pick<PageProps<'/flights'>, 'searchParams'>) {
  const query = await searchParams
  const filters = normalizeFlightQuery({
    from: readQueryValue(query.from),
    to: readQueryValue(query.to),
    date: readQueryValue(query.date)
  })
  const active = Boolean(filters.from || filters.to || filters.date)

  return (
    <>
      {active ? (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
          <p className="text-sm text-slate-200">
            <span className="font-mono text-[11px] uppercase tracking-widest text-slate-500">
              Tu búsqueda
            </span>
            <span className="mt-1 block">
              {routeLabel(filters.from, filters.to, filters.date)}
            </span>
          </p>
          <Link
            href="/flights"
            className="font-mono text-xs uppercase tracking-widest text-sodium transition-colors hover:text-sodium-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sodium">
            Ver todas
          </Link>
        </div>
      ) : null}
      <FlightList from={filters.from} to={filters.to} date={filters.date} />
    </>
  )
}
