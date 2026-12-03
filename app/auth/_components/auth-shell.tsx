import Link from 'next/link'
import type { ReactNode } from 'react'
import { AirplaneTiltIcon } from '@phosphor-icons/react/ssr'

// Split layout: a CSS-only departure-board visual on the left (hidden on small
// screens) and the form on a glass card on the right.
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink px-5 py-10 text-slate-200">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(60%_80%_at_50%_0%,rgb(245_165_36/0.16),transparent)]"
      />
      <div className="relative grid w-full max-w-5xl items-stretch gap-8 lg:grid-cols-[1.1fr_1fr]">
        <AuthVisual />
        <div className="flex flex-col justify-center">
          <Link
            href="/"
            className="mb-6 font-mono text-xs uppercase tracking-[0.3em] text-sodium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sodium lg:hidden"
          >
            Night Departures
          </Link>
          <div className="glass-panel rounded-3xl p-7 shadow-2xl shadow-black/40 sm:p-9">{children}</div>
        </div>
      </div>
    </main>
  )
}

function AuthVisual() {
  return (
    <aside
      aria-hidden
      className="auth-visual glass-panel relative hidden min-h-[560px] flex-col justify-between overflow-hidden rounded-3xl p-9 lg:flex"
    >
      <div className="auth-visual-glow" />
      <p className="relative font-mono text-xs uppercase tracking-[0.3em] text-sodium">Night Departures</p>

      <div className="relative">
        <div className="auth-route">
          <span className="auth-route-dot" />
          <span className="auth-route-line" />
          <AirplaneTiltIcon weight="fill" className="auth-route-plane size-7 text-sodium" />
          <span className="auth-route-line" />
          <span className="auth-route-dot" />
        </div>
        <div className="mt-3 flex justify-between font-mono text-xs uppercase tracking-widest text-slate-500">
          <span>Tonight</span>
          <span>Anywhere</span>
        </div>
      </div>

      <div className="relative">
        <h2 className="max-w-xs text-4xl font-semibold leading-tight tracking-tight text-white">
          Your seat, held while you decide.
        </h2>
        <p className="mt-4 max-w-xs text-slate-400">
          Keep your bookings in one place and pick up where you left off on any device.
        </p>
      </div>
    </aside>
  )
}
