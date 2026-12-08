import Link from 'next/link'
import { Suspense } from 'react'
import { SessionNav } from '@/app/_components/session-nav'

export default function CheckoutLayout({ children }: LayoutProps<'/checkout'>) {
  return (
    <div className="relative min-h-screen flex-1 overflow-hidden bg-ink text-slate-200">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_80%_at_50%_0%,rgb(245_165_36/0.14),transparent)]"
      />
      <header className="page-gutter page-safe-top relative mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <Link
          href="/"
          className="font-mono text-[11px] uppercase tracking-[0.22em] text-sodium sm:text-xs sm:tracking-[0.3em]"
        >
          Salidas nocturnas
        </Link>
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-x-4 gap-y-2 sm:gap-6">
          <span className="font-mono text-[11px] uppercase tracking-widest text-slate-500 sm:text-xs">Pago seguro</span>
          <Suspense fallback={<span className="h-4 w-16" aria-hidden />}>
            <SessionNav />
          </Suspense>
        </div>
      </header>
      <div className="page-gutter relative mx-auto w-full max-w-3xl pt-8 pb-[max(4.5rem,env(safe-area-inset-bottom))] sm:pt-10 sm:pb-20">
        {children}
      </div>
    </div>
  )
}
