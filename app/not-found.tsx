import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="page-gutter relative flex min-h-screen flex-1 items-center justify-center overflow-hidden bg-ink py-16 text-slate-200">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(60%_80%_at_50%_0%,rgb(245_165_36/0.16),transparent)]"
      />
      <div className="relative max-w-xl text-center">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-sodium">Salidas nocturnas</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-balance text-white sm:mt-5 sm:text-5xl">No encontramos esta página</h1>
        <p className="mx-auto mt-5 max-w-md text-base text-pretty text-slate-400 sm:mt-6 sm:text-lg">
          El enlace no existe o el vuelo ya no está disponible.
        </p>
        <div className="mt-10">
          <Link
            href="/flights"
            className="rounded-full bg-sodium px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-sodium-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium"
          >
            Ver vuelos
          </Link>
        </div>
      </div>
    </main>
  )
}
