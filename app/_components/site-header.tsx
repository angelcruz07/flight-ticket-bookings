import Link from 'next/link'
import { Suspense } from 'react'
import { AirplaneTiltIcon } from '@phosphor-icons/react/ssr'
import { SessionNav } from './session-nav'

const links = [
  { href: '/#destinos', label: 'Destinos' },
  { href: '/#salidas', label: 'Salidas' },
  { href: '/#experiencia', label: 'Experiencia' }
]

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/80 backdrop-blur-md">
      <div className="page-gutter mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-3 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sodium">
          <span className="grid size-9 place-items-center rounded-full bg-sodium text-ink">
            <AirplaneTiltIcon weight="fill" className="size-5" aria-hidden />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold tracking-tight text-white">
              Salidas nocturnas
            </span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.28em] text-sodium">
              Aerolínea
            </span>
          </span>
        </Link>
        <nav className="flex min-w-0 flex-wrap items-center justify-end gap-x-4 gap-y-2 sm:gap-x-6">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hidden font-mono text-[11px] uppercase tracking-widest text-slate-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sodium sm:inline sm:text-xs">
              {link.label}
            </Link>
          ))}
          <Link
            href="/flights"
            className="font-mono text-[11px] uppercase tracking-widest text-slate-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sodium sm:text-xs">
            Vuelos
          </Link>
          <Suspense fallback={<span className="h-4 w-16" aria-hidden />}>
            <SessionNav />
          </Suspense>
        </nav>
      </div>
    </header>
  )
}
