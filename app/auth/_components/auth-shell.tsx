import Link from 'next/link'
import type { ReactNode } from 'react'
import { AirplaneTiltIcon } from '@phosphor-icons/react/ssr'

// Split layout: a CSS-only departure-board visual on the left (hidden on small
// screens) and the form on a glass card on the right.
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="page-gutter relative flex min-h-screen items-center justify-center overflow-hidden bg-ink py-8 text-slate-200 sm:py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(60%_80%_at_50%_0%,rgb(245_165_36/0.16),transparent)]"
      />
      <div className="relative grid w-full max-w-5xl items-stretch gap-8 lg:grid-cols-[1.1fr_1fr]">
        <AuthVisual />
        <div className="mx-auto flex w-full max-w-md flex-col justify-center lg:mx-0 lg:max-w-none">
          <Link
            href="/"
            className="mb-6 font-mono text-[11px] uppercase tracking-[0.22em] text-sodium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sodium sm:text-xs sm:tracking-[0.3em] lg:hidden"
          >
            Salidas nocturnas
          </Link>
          <div className="glass-panel rounded-3xl p-5 shadow-2xl shadow-black/40 sm:p-9">{children}</div>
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
      <p className="relative font-mono text-xs uppercase tracking-[0.3em] text-sodium">Salidas nocturnas</p>

      <div className="relative">
        <div className="auth-route">
          <span className="auth-route-dot" />
          <span className="auth-route-line" />
          <AirplaneTiltIcon weight="fill" className="auth-route-plane size-7 text-sodium" />
          <span className="auth-route-line" />
          <span className="auth-route-dot" />
        </div>
        <div className="mt-3 flex justify-between font-mono text-xs uppercase tracking-widest text-slate-500">
          <span>Esta noche</span>
          <span>A cualquier lugar</span>
        </div>
      </div>

      <div className="relative">
        <h2 className="max-w-xs text-4xl font-semibold leading-tight tracking-tight text-white">
          Tu asiento, reservado mientras decides.
        </h2>
        <p className="mt-4 max-w-xs text-slate-400">
          Guarda tus reservas en un solo lugar y retoma donde lo dejaste en cualquier dispositivo.
        </p>
      </div>
    </aside>
  )
}
