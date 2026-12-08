import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AirplaneTiltIcon } from '@phosphor-icons/react/ssr'
import { CabinExperience } from './_components/cabin-experience'
import { DepartureBoard } from './_components/departure-board'
import { DestinationGrid } from './_components/destination-grid'
import { FlightSearchPanel } from './_components/flight-search-panel'
import { SiteFooter } from './_components/site-footer'
import { SiteHeader } from './_components/site-header'

export const metadata: Metadata = {
  title: 'Salidas nocturnas',
  description:
    'Aerolínea nocturna. Busca una ruta, elige tu asiento y resérvalo mientras pagas.'
}

const highlights = [
  'Asiento a la vista',
  'Reserva durante el pago',
  'Pase al confirmar'
]

export default function Home() {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-ink text-slate-200">
      <SiteHeader />
      <main className="flex-1">
        <section className="night-sky relative isolate overflow-clip">
          <div aria-hidden className="night-runway" />
          <div
            aria-hidden
            className="hero-aircraft pointer-events-none absolute top-[14%] right-[8%] hidden text-white/90 sm:block">
            <AirplaneTiltIcon weight="fill" className="size-20 lg:size-28" />
          </div>
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-r from-ink/80 via-ink/35 to-transparent"
          />
          <div className="page-gutter relative z-10 mx-auto w-full max-w-6xl pt-14 pb-16 sm:pt-20 sm:pb-24">
            <p className="font-mono text-xs uppercase tracking-[0.32em] text-sodium">
              Rutas nocturnas
            </p>
            <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-balance text-white sm:text-6xl lg:text-7xl">
              Vuela de noche.
              <span className="mt-1 block text-sodium-soft">
                Llega con el día.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base text-pretty text-slate-300 sm:text-lg">
              Salidas entre América, Europa y Asia. Eliges el asiento en la
              cabina y lo apartamos mientras completas el pago.
            </p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {highlights.map((item) => (
                <li
                  key={item}
                  className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-sm text-slate-200">
                  {item}
                </li>
              ))}
            </ul>
            <div id="buscar" className="mt-10 scroll-mt-28 sm:mt-12">
              <Suspense
                fallback={
                  <div
                    aria-hidden
                    className="h-48 animate-pulse rounded-[1.75rem] bg-white/10"
                  />
                }>
                <FlightSearchPanel />
              </Suspense>
            </div>
          </div>
        </section>
        <Suspense
          fallback={
            <div
              aria-hidden
              className="page-gutter mx-auto h-80 w-full max-w-6xl"
            />
          }>
          <DestinationGrid />
        </Suspense>
        <Suspense
          fallback={
            <div aria-hidden className="h-80 border-t border-white/10" />
          }>
          <DepartureBoard />
        </Suspense>
        <CabinExperience />
      </main>
      <SiteFooter />
    </div>
  )
}
