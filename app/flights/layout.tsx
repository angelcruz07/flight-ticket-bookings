import Link from 'next/link'
import { Suspense } from 'react'
import { SessionNav } from '@/app/_components/session-nav'

export default function FlightsLayout({ children }: LayoutProps<'/flights'>) {
  return (
    <div className="relative min-h-screen flex-1 overflow-hidden bg-ink text-slate-200">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_80%_at_50%_0%,rgb(245_165_36/0.14),transparent)]"
      />
      <header className="page-gutter page-safe-top relative mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <Link
          href="/"
          className="font-mono text-[11px] uppercase tracking-[0.22em] text-sodium sm:text-xs sm:tracking-[0.3em]"
        >
          Salidas nocturnas
        </Link>
        <nav className="flex min-w-0 flex-wrap items-center justify-end gap-x-4 gap-y-2 sm:gap-6">
          <Link
            href="/flights"
            className="font-mono text-[11px] uppercase tracking-widest text-slate-400 transition-colors hover:text-slate-100 sm:text-xs"
          >
            <span className="sm:hidden">Vuelos</span>
            <span className="hidden sm:inline">Todos los vuelos</span>
          </Link>
          <Suspense fallback={<span className="h-4 w-16" aria-hidden />}>
            <SessionNav />
          </Suspense>
        </nav>
      </header>
      <div className="page-gutter relative mx-auto w-full max-w-5xl pt-8 pb-[max(4.5rem,env(safe-area-inset-bottom))] sm:pt-10 sm:pb-20">
        {children}
      </div>
    </div>
  )
}
