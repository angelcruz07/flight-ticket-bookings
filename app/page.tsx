import Link from 'next/link'

export default function Home() {
  return (
    <main className="relative flex min-h-screen flex-1 items-center justify-center overflow-hidden bg-ink px-6 text-slate-200">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(60%_80%_at_50%_0%,rgb(245_165_36/0.16),transparent)]"
      />
      <div className="relative max-w-2xl text-center">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-sodium">Night Departures</p>
        <h1 className="mt-5 text-5xl font-semibold tracking-tight text-white sm:text-6xl">
          Your seat, held while you decide.
        </h1>
        <p className="mx-auto mt-6 max-w-lg text-lg text-slate-400">
          Browse tonight&apos;s departures, pick a seat and keep it reserved until you check out.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/flights"
            className="rounded-full bg-sodium px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-sodium-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium"
          >
            Browse flights
          </Link>
          <Link
            href="/auth/sign-in"
            className="glass-panel rounded-full px-6 py-3 text-sm font-medium text-slate-200 transition-colors hover:border-white/30"
          >
            Sign in
          </Link>
        </div>
      </div>
    </main>
  )
}
