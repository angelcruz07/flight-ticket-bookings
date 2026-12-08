import Link from 'next/link'
import { cacheLife, cacheTag } from 'next/cache'
import type { FlightDTO } from '@/src/flights/interface-adapters/flight.dto'
import { getCachedFlights } from '@/app/flights/_lib/get-cached-flights'
import { DestinationCard } from './destination-card'

function cheapestByDestination(flights: FlightDTO[]): FlightDTO[] {
  const byDestination = new Map<string, FlightDTO>()
  for (const flight of flights) {
    const current = byDestination.get(flight.destination)
    if (!current || flight.priceCents < current.priceCents)
      byDestination.set(flight.destination, flight)
  }
  return [...byDestination.values()]
}

export async function DestinationGrid() {
  'use cache'
  cacheTag('flights')
  cacheLife('hours')

  const featured = cheapestByDestination(await getCachedFlights())
  if (featured.length === 0) return null

  return (
    <section id="destinos" className="scroll-mt-24">
      <div className="page-gutter mx-auto w-full max-w-6xl py-16 sm:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-sodium">
              Destinos
            </p>
            <h2 className="mt-3 max-w-xl text-3xl font-semibold tracking-tight text-balance text-white sm:text-4xl">
              Rutas para salir de noche
            </h2>
          </div>
          <Link
            href="/flights"
            className="font-mono text-xs uppercase tracking-widest text-slate-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sodium">
            Ver todas las salidas
          </Link>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((flight) => (
            <li key={flight.destination}>
              <DestinationCard flight={flight} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
