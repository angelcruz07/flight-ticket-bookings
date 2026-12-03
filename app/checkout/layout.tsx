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
      <header className="relative mx-auto flex w-full max-w-3xl items-center justify-between px-6 pt-8">
        <Link href="/" className="font-mono text-xs uppercase tracking-[0.3em] text-sodium">
          Night Departures
        </Link>
        <div className="flex items-center gap-6">
          <span className="font-mono text-xs uppercase tracking-widest text-slate-500">Secure checkout</span>
          <Suspense fallback={<span className="h-4 w-16" aria-hidden />}>
            <SessionNav />
          </Suspense>
        </div>
      </header>
      <div className="relative mx-auto w-full max-w-3xl px-6 pb-20 pt-10">{children}</div>
    </div>
  )
}
