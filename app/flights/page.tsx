import type { Metadata } from 'next'
import { Suspense } from 'react'
import { FlightListSkeleton } from './_components/flight-list-skeleton'
import { FlightResults } from './_components/flight-results'

export const metadata: Metadata = {
  title: 'Vuelos | Salidas nocturnas',
  description: 'Explora las salidas y elige tu asiento.'
}

export default function FlightsPage(props: PageProps<'/flights'>) {
  return (
    <main>
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-slate-500">
        Tablero de salidas
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-balance text-white sm:text-5xl">
        ¿A dónde vas?
      </h1>
      <p className="mt-4 max-w-xl text-pretty text-slate-400">
        Elige una salida, selecciona tu asiento y resérvalo mientras pagas.
      </p>
      <div className="mt-10">
        <Suspense fallback={<FlightListSkeleton />}>
          <FlightResults searchParams={props.searchParams} />
        </Suspense>
      </div>
    </main>
  )
}
