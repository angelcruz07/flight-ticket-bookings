import Link from 'next/link'

export default function Home() {
  return (
    <main className="page-gutter relative flex min-h-screen flex-1 items-center justify-center overflow-hidden bg-ink py-16 text-slate-200">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(60%_80%_at_50%_0%,rgb(245_165_36/0.16),transparent)]"
      />
      <div className="relative max-w-2xl text-center">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-sodium">Salidas nocturnas</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-balance text-white sm:mt-5 sm:text-6xl">
          Tu asiento, reservado mientras decides.
        </h1>
        <p className="mx-auto mt-5 max-w-lg text-base text-pretty text-slate-400 sm:mt-6 sm:text-lg">
          Mira las salidas de esta noche, elige un asiento y mantenlo reservado hasta que pagues.
        </p>
        <div className="mx-auto mt-8 flex w-full max-w-xs flex-col items-stretch gap-3 sm:mt-10 sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-4">
          <Link
            href="/flights"
            className="rounded-full bg-sodium px-6 py-3 text-center text-sm font-semibold text-ink transition-colors hover:bg-sodium-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium"
          >
            Ver vuelos
          </Link>
          <Link
            href="/auth/sign-in"
            className="glass-panel rounded-full px-6 py-3 text-center text-sm font-medium text-slate-200 transition-colors hover:border-white/30"
          >
            Iniciar sesión
          </Link>
        </div>
      </div>
    </main>
  )
}
